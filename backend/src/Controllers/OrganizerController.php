<?php

declare(strict_types=1);

namespace EventSphere\Controllers;

use EventSphere\Database;
use EventSphere\Http\JsonResponse;
use EventSphere\Market;
use EventSphere\OrganizerDocumentStorage;
use EventSphere\Repositories\BookingRepository;
use EventSphere\Repositories\EventRepository;
use EventSphere\Repositories\OrganizerRepository;
use EventSphere\Repositories\OrganizerImageRepository;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;
use Psr\Http\Message\UploadedFileInterface;
use Slim\Psr7\Stream;
use Throwable;

final class OrganizerController
{
    private const APPLICATION_LIMITS = [
        'business_name' => 140, 'phone' => 24, 'district' => 64, 'address' => 250,
    ];

    public function __construct(
        private readonly array $database,
        private readonly OrganizerDocumentStorage $storage,
    ) {
    }

    public function submit(ServerRequestInterface $request, ResponseInterface $response): ResponseInterface
    {
        if (!$this->storage->configured()) {
            return $this->error($response, 503, 'storage_unavailable', 'Document upload is temporarily unavailable.');
        }
        if (!str_starts_with(strtolower($request->getHeaderLine('Content-Type')), 'multipart/form-data;')) {
            return $this->error($response, 415, 'unsupported_media_type', 'Submit the form with multipart form data.');
        }

        $user = $request->getAttribute('auth.user');
        $body = (array) $request->getParsedBody();
        [$fields, $errors] = $this->validateBusinessFields($body, self::APPLICATION_LIMITS);
        $this->validateCategories($body, $fields, $errors);

        $uploads = $request->getUploadedFiles()['documents'] ?? [];
        $documents = [];
        if (!is_array($uploads)) {
            $errors['documents'] = 'Choose a trade license or business proof.';
        } else {
            foreach ($uploads as $type => $upload) {
                if (!in_array($type, OrganizerDocumentStorage::TYPES, true) || !$upload instanceof UploadedFileInterface) {
                    $errors['documents'] = 'Choose supported document types.';
                    continue;
                }
                if ($upload->getError() === UPLOAD_ERR_NO_FILE) {
                    continue;
                }
                $document = $this->storage->inspect($upload);
                if ($document === null) {
                    $errors['documents'] = 'Upload PDF, JPEG, or PNG files of up to 5 MB each.';
                    continue;
                }
                $documents[$type] = $document;
            }
        }
        if ($documents === []) {
            $errors['documents'] ??= 'Upload at least one document. Each file must be 5 MB or smaller.';
        }
        if ($errors !== []) {
            return $this->error($response, 422, 'validation_error', 'Check the highlighted application fields.', $errors);
        }

        $repository = $this->repository();
        $newNames = [];
        try {
            foreach ($documents as $type => $document) {
                $this->storage->store($uploads[$type], $document['storage_name']);
                $newNames[] = $document['storage_name'];
            }
            $oldNames = $repository->submit($user['id'], $fields, $documents);
        } catch (Throwable $error) {
            $this->removeDocuments($newNames);
            throw $error;
        }
        if ($oldNames === null) {
            $this->removeDocuments($newNames);
            return $this->error($response, 409, 'application_locked', 'Only new or rejected applications can be submitted.');
        }
        $this->removeDocuments($oldNames);

        return JsonResponse::write($response, ['data' => $repository->application($user['id'])], 201)
            ->withHeader('Cache-Control', 'private, no-store');
    }

    public function documentUrl(ServerRequestInterface $request, ResponseInterface $response, array $args): ResponseInterface
    {
        $user = $request->getAttribute('auth.user');
        if ($this->repository()->accessibleDocument($args['id'], $user) === null) {
            return $this->error($response, 404, 'document_not_found', 'Document not found.');
        }
        if (!$this->storage->configured()) {
            return $this->error($response, 503, 'storage_unavailable', 'Document download is temporarily unavailable.');
        }

        return JsonResponse::write($response, [
            'data' => ['path' => 'files/' . $this->storage->sign($args['id'], $user['id'])],
        ])->withHeader('Cache-Control', 'private, no-store');
    }

    public function downloadDocument(ServerRequestInterface $request, ResponseInterface $response, array $args): ResponseInterface
    {
        $user = $request->getAttribute('auth.user');
        $id = $this->storage->configured() ? $this->storage->verify($args['token'], $user['id']) : null;
        if ($id === null) {
            return $this->error($response, 403, 'invalid_document_link', 'This document link is invalid or expired.');
        }
        $document = $this->repository()->accessibleDocument($id, $user);
        $file = $document === null ? null : $this->storage->open($document['storage_name']);
        if ($file === null) {
            return $this->error($response, 404, 'document_not_found', 'Document not found.');
        }

        return $response->withBody(new Stream($file))
            ->withHeader('Content-Type', $document['mime_type'])
            ->withHeader('Content-Length', (string) $document['size_bytes'])
            ->withHeader('Content-Disposition', 'attachment; filename="' . $document['original_name'] . '"')
            ->withHeader('Referrer-Policy', 'no-referrer')
            ->withHeader('Cache-Control', 'private, no-store');
    }

    public function reviewQueue(ServerRequestInterface $request, ResponseInterface $response): ResponseInterface
    {
        $params = $request->getQueryParams();
        $status = $params['status'] ?? 'pending';
        $page = filter_var($params['page'] ?? 1, FILTER_VALIDATE_INT, ['options' => [
            'min_range' => 1, 'max_range' => 2147483647,
        ]]);
        if (!in_array($status, ['pending', 'approved', 'rejected'], true) || $page === false) {
            return $this->error($response, 422, 'validation_error', 'Choose a valid status and page.');
        }

        return JsonResponse::write($response, $this->repository()->reviewQueue($status, $page))
            ->withHeader('Cache-Control', 'private, no-store');
    }

    public function review(ServerRequestInterface $request, ResponseInterface $response, array $args): ResponseInterface
    {
        $body = (array) $request->getParsedBody();
        $status = $body['status'] ?? null;
        $documentId = $body['document_id'] ?? null;
        $reason = $body['reason'] ?? null;
        $errors = [];
        if (!in_array($status, ['approved', 'rejected'], true)) {
            $errors['status'] = 'Choose approved or rejected.';
        }
        if (!is_string($documentId) || !preg_match('/\A[1-9][0-9]{0,19}\z/', $documentId)) {
            $errors['document_id'] = 'Provide a document ID from this submission.';
        }
        if ($status === 'rejected' && (!is_string($reason) || trim($reason) === '' || !mb_check_encoding($reason, 'UTF-8')
            || mb_strlen(trim($reason), 'UTF-8') > 500)) {
            $errors['reason'] = 'Enter a rejection reason with 1 to 500 characters.';
        }
        if ($errors !== []) {
            return $this->error($response, 422, 'validation_error', 'Check the review fields.', $errors);
        }

        $reviewer = $request->getAttribute('auth.user')['id'];
        $updated = $this->repository()->review(
            $args['id'],
            $documentId,
            $reviewer,
            $status,
            $status === 'rejected' ? trim($reason) : null,
        );
        if (!$updated) {
            return $this->error($response, 409, 'application_changed', 'This submission is no longer pending. Refresh to see the latest application.');
        }

        return JsonResponse::write($response, ['data' => ['verification_status' => $status]])
            ->withHeader('Cache-Control', 'private, no-store');
    }

    private function removeDocuments(array $names): void
    {
        foreach ($names as $name) {
            try {
                $this->storage->remove($name);
            } catch (Throwable) {
                error_log('An organizer document could not be removed from private storage.');
            }
        }
    }

    private function error(
        ResponseInterface $response,
        int $status,
        string $code,
        string $message,
        array $fields = [],
    ): ResponseInterface {
        $error = ['code' => $code, 'message' => $message];
        if ($fields !== []) {
            $error['fields'] = $fields;
        }

        return JsonResponse::write($response, ['error' => $error], $status)
            ->withHeader('Cache-Control', 'private, no-store');
    }

    public function application(ServerRequestInterface $request, ResponseInterface $response): ResponseInterface
    {
        $user = $request->getAttribute('auth.user');
        $connection = Database::connect($this->database);

        return JsonResponse::write($response, [
            'data' => (new OrganizerRepository($connection))->application($user['id']),
            'meta' => ['districts' => Market::DISTRICTS, 'logo_path' => (new OrganizerImageRepository($connection))->logoPath($user['id'])],
        ])
            ->withHeader('Cache-Control', 'private, no-store');
    }

    public function updateProfile(ServerRequestInterface $request, ResponseInterface $response): ResponseInterface
    {
        $mediaType = strtolower(trim(explode(';', $request->getHeaderLine('Content-Type'), 2)[0]));
        if ($mediaType !== 'application/json') {
            return $this->error($response, 415, 'unsupported_media_type', 'Send profile changes as JSON.');
        }

        $body = (array) $request->getParsedBody();
        $editable = ['phone' => true, 'category_specialization' => true, 'category_specializations' => true, 'bio' => true];
        if ($body === [] || array_diff_key($body, $editable) !== []) {
            return $this->error($response, 422, 'invalid_profile_fields', 'Provide a phone number, event category, or business description.');
        }

        $limits = array_intersect_key(self::APPLICATION_LIMITS, $editable, $body);
        [$fields, $errors] = $this->validateBusinessFields($body, $limits);
        if (array_key_exists('category_specializations', $body) || array_key_exists('category_specialization', $body)) {
            $this->validateCategories($body, $fields, $errors);
        }
        if (array_key_exists('bio', $body)) {
            $bio = $body['bio'];
            if ($bio !== null && (!is_string($bio) || !mb_check_encoding($bio, 'UTF-8')
                || mb_strlen(trim($bio), 'UTF-8') > 600 || preg_match('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/', $bio))) {
                $errors['bio'] = 'Enter a business description with up to 600 characters.';
            } else {
                $bio = trim($bio ?? '');
                $fields['bio'] = $bio === '' ? null : $bio;
            }
        }
        if ($errors !== []) {
            return $this->error($response, 422, 'validation_error', 'Check the highlighted profile fields.', $errors);
        }

        $user = $request->getAttribute('auth.user');
        $profile = $this->repository()->updateProfile($user['id'], $fields);
        if ($profile === null) {
            return $this->error($response, 409, 'profile_not_approved', 'An approved application is required to edit these profile details.');
        }

        return JsonResponse::write($response, ['data' => $profile])
            ->withHeader('Cache-Control', 'private, no-store');
    }

    public function dashboard(ServerRequestInterface $request, ResponseInterface $response): ResponseInterface
    {
        $userId = $request->getAttribute('auth.user')['id'];
        $connection = Database::connect($this->database);
        $overview = Database::transaction($connection, static function () use ($connection, $userId): array {
            $listings = (new EventRepository($connection))->organizerOverview($userId);
            $listings['bookings'] = (new BookingRepository($connection))->organizerOverview($userId);
            return $listings;
        });

        return JsonResponse::write($response, ['data' => $overview])
            ->withHeader('Cache-Control', 'private, no-store');
    }

    private function validateBusinessFields(array $body, array $limits): array
    {
        $fields = [];
        $errors = [];
        foreach ($limits as $field => $limit) {
            $value = $body[$field] ?? null;
            if (!is_string($value) || trim($value) === '' || !mb_check_encoding($value, 'UTF-8')
                || mb_strlen(trim($value), 'UTF-8') > $limit || preg_match('/[\x00-\x1F\x7F]/', $value)) {
                $errors[$field] = sprintf('Enter text with 1 to %d characters.', $limit);
                continue;
            }
            $fields[$field] = trim($value);
        }

        if (isset($fields['phone']) && !preg_match('/\A(?:\+880|880|0)\d{8,10}\z/', str_replace([' ', '-'], '', $fields['phone']))) {
            $errors['phone'] = 'Enter a Bangladesh phone number, such as 01712345678 or +8801712345678.';
        }
        if (isset($fields['district']) && !in_array($fields['district'], Market::DISTRICTS, true)) {
            $errors['district'] = 'Choose a district in Bangladesh.';
        }
        return [$fields, $errors];
    }

    private function validateCategories(array $body, array &$fields, array &$errors): void
    {
        $field = array_key_exists('category_specializations', $body) || !array_key_exists('category_specialization', $body)
            ? 'category_specializations' : 'category_specialization';
        $categories = $field === 'category_specializations' ? ($body[$field] ?? []) : [$body[$field]];
        $selected = [];
        if (is_array($categories) && array_is_list($categories) && count($categories) <= count(Market::EVENT_CATEGORIES)) {
            foreach ($categories as $category) {
                if (!is_string($category) || !in_array(trim($category), Market::EVENT_CATEGORIES, true)) {
                    $errors[$field] = 'Choose supported event categories.';
                    return;
                }
                $selected[trim($category)] = true;
            }
        }
        if ($selected === []) {
            $errors[$field] = 'Select at least one event category.';
            return;
        }

        $fields['category_specialization'] = implode(',', array_keys($selected));
    }

    private function repository(): OrganizerRepository
    {
        return new OrganizerRepository(Database::connect($this->database));
    }
}
