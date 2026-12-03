<?php

declare(strict_types=1);

namespace EventSphere\Controllers;

use DateTimeImmutable;
use DateTimeZone;
use EventSphere\BookingConflict;
use EventSphere\Database;
use EventSphere\Http\JsonResponse;
use EventSphere\Market;
use EventSphere\Repositories\EventManagementRepository;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;

final class EventManagementController
{
    private const FIELD_LIMITS = [
        'title' => 160,
        'description' => 4000,
        'category' => 16,
        'type' => 12,
        'event_date' => 16,
        'venue' => 160,
        'district' => 64,
        'location' => 160,
        'price' => 13,
    ];

    public function __construct(private readonly array $database)
    {
    }

    public function listOwned(ServerRequestInterface $request, ResponseInterface $response): ResponseInterface
    {
        $page = $this->page($request);
        if ($page === false) {
            return $this->error($response, 422, 'validation_error', 'Enter a valid page number.');
        }

        $repository = $this->repository();
        $userId = $request->getAttribute('auth.user')['id'];
        $list = $repository->listOwned($userId, $page);
        $list['meta']['can_manage'] = $repository->canManage($userId);
        $list['meta']['districts'] = Market::DISTRICTS;

        return $this->json($response, $list);
    }

    public function showOwned(ServerRequestInterface $request, ResponseInterface $response, array $args): ResponseInterface
    {
        $repository = $this->repository();
        $userId = $request->getAttribute('auth.user')['id'];
        $event = $repository->owned($userId, $args['id']);
        if ($event === null) {
            return $this->error($response, 404, 'event_not_found', 'Listing not found.');
        }

        return $this->json($response, [
            'data' => $event,
            'meta' => ['can_manage' => $repository->canManage($userId), 'districts' => Market::DISTRICTS],
        ]);
    }

    public function create(ServerRequestInterface $request, ResponseInterface $response): ResponseInterface
    {
        $repository = $this->repository();
        $userId = $request->getAttribute('auth.user')['id'];
        if (!$repository->canManage($userId)) {
            return $this->verificationRequired($response);
        }

        [$fields, $errors] = $this->validate((array) $request->getParsedBody());
        if ($errors !== []) {
            return $this->error($response, 422, 'validation_error', 'Check the listing fields.', $errors);
        }

        $event = $repository->create($userId, $fields);

        return $event === null ? $this->verificationRequired($response) : $this->json($response, ['data' => $event], 201);
    }

    public function update(ServerRequestInterface $request, ResponseInterface $response, array $args): ResponseInterface
    {
        return $this->change($request, $response, $args['id'], false);
    }

    public function cancel(ServerRequestInterface $request, ResponseInterface $response, array $args): ResponseInterface
    {
        return $this->change($request, $response, $args['id'], true);
    }

    private function change(ServerRequestInterface $request, ResponseInterface $response, string $id, bool $cancel): ResponseInterface
    {
        $repository = $this->repository();
        $userId = $request->getAttribute('auth.user')['id'];
        if ($repository->owned($userId, $id) === null) {
            return $this->error($response, 404, 'event_not_found', 'Listing not found.');
        }
        if (!$repository->canManage($userId)) {
            return $this->verificationRequired($response);
        }

        $body = (array) $request->getParsedBody();
        [$fields, $errors] = $cancel ? [[], []] : $this->validate($body);
        $revision = $this->revision($body);
        if ($revision === false) {
            $errors['revision'] = 'Reload the listing and try again.';
        }
        if ($errors !== []) {
            return $this->error($response, 422, 'validation_error', 'Check the listing fields.', $errors);
        }

        try {
            $changed = $cancel ? $repository->cancel($userId, $id, $revision) : $repository->update($userId, $id, $revision, $fields);
        } catch (BookingConflict $error) {
            return $this->error($response, $error->status, $error->errorCode, $error->getMessage());
        }
        if (!$changed) {
            return $this->conflict($response);
        }

        return $this->json($response, ['data' => $repository->owned($userId, $id)]);
    }

    public function reviewQueue(ServerRequestInterface $request, ResponseInterface $response): ResponseInterface
    {
        $status = $request->getQueryParams()['status'] ?? 'pending';
        $search = $request->getQueryParams()['q'] ?? '';
        $page = $this->page($request);
        if ($page === false || !in_array($status, ['pending', 'approved', 'rejected', 'cancelled', 'completed'], true)) {
            return $this->error($response, 422, 'validation_error', 'Choose a valid status and page.');
        }

        if (!is_string($search) || !mb_check_encoding($search, 'UTF-8') || mb_strlen(trim($search), 'UTF-8') > 120) {
            return $this->error($response, 422, 'validation_error', 'Search using up to 120 characters.');
        }

        return $this->json($response, $this->repository()->reviewQueue($status, $page, trim($search)));
    }

    public function review(ServerRequestInterface $request, ResponseInterface $response, array $args): ResponseInterface
    {
        $body = (array) $request->getParsedBody();
        $status = $body['status'] ?? null;
        $reason = $body['reason'] ?? null;
        $revision = $this->revision($body);
        $errors = [];
        if (!in_array($status, ['approved', 'rejected'], true)) {
            $errors['status'] = 'Choose approved or rejected.';
        }
        if ($revision === false) {
            $errors['revision'] = 'Reload the listing and try again.';
        }
        if ($status === 'rejected' && (!is_string($reason) || !mb_check_encoding($reason, 'UTF-8')
            || trim($reason) === '' || mb_strlen(trim($reason), 'UTF-8') > 500
            || preg_match('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/', $reason))) {
            $errors['reason'] = 'Enter a rejection reason with 1 to 500 characters.';
        }
        if ($errors !== []) {
            return $this->error($response, 422, 'validation_error', 'Check the review fields.', $errors);
        }

        $userId = $request->getAttribute('auth.user')['id'];
        if (!$this->repository()->review($args['id'], $revision, $userId, $status, $status === 'rejected' ? trim($reason) : null)) {
            return $this->conflict($response);
        }

        return $this->json($response, ['data' => ['status' => $status]]);
    }

    private function validate(array $body): array
    {
        $fields = [];
        $errors = [];
        foreach (self::FIELD_LIMITS as $field => $limit) {
            $value = $body[$field] ?? null;
            $controls = $field === 'description' ? '/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/' : '/[\x00-\x1F\x7F]/';
            if (!is_string($value) || !mb_check_encoding($value, 'UTF-8') || trim($value) === ''
                || mb_strlen(trim($value), 'UTF-8') > $limit || preg_match($controls, $value)) {
                $errors[$field] = sprintf('Enter 1 to %d characters.', $limit);
                continue;
            }
            $fields[$field] = trim($value);
        }

        foreach ([
            'category' => [Market::EVENT_CATEGORIES, 'Choose a supported event category.'],
            'type' => [['ticketed', 'service'], 'Choose a ticketed event or a service package.'],
            'district' => [Market::DISTRICTS, 'Choose a district in Bangladesh.'],
        ] as $field => [$valid, $message]) {
            if (isset($fields[$field]) && !in_array($fields[$field], $valid, true)) {
                $errors[$field] = $message;
            }
        }

        if (isset($fields['event_date'])) {
            $date = DateTimeImmutable::createFromFormat('!Y-m-d\TH:i', $fields['event_date'], new DateTimeZone(Market::TIME_ZONE));
            if ($date === false || $date->format('Y-m-d\TH:i') !== $fields['event_date'] || $date <= new DateTimeImmutable()) {
                $errors['event_date'] = 'Choose a valid future date and time in Bangladesh.';
            } else {
                $fields['event_date'] = $date->setTimezone(new DateTimeZone('UTC'))->format('Y-m-d H:i:s');
            }
        }
        if (isset($fields['price']) && !preg_match('/\A[0-9]{1,10}(?:\.[0-9]{1,2})?\z/', $fields['price'])) {
            $errors['price'] = 'Enter a non-negative BDT amount with up to two decimal places.';
        }

        $capacity = filter_var($body['capacity'] ?? null, FILTER_VALIDATE_INT, ['options' => [
            'min_range' => 1, 'max_range' => 1000000,
        ]]);
        if ($capacity === false || is_bool($body['capacity'] ?? null)) {
            $errors['capacity'] = 'Enter a whole number from 1 to 1,000,000.';
        }
        $fields['capacity'] = $capacity;

        return [$fields, $errors];
    }

    private function revision(array $body): int|false
    {
        $value = $body['revision'] ?? null;

        return is_bool($value) ? false : filter_var($value, FILTER_VALIDATE_INT, ['options' => [
            'min_range' => 1, 'max_range' => 4294967295,
        ]]);
    }

    private function page(ServerRequestInterface $request): int|false
    {
        return filter_var($request->getQueryParams()['page'] ?? 1, FILTER_VALIDATE_INT, ['options' => [
            'min_range' => 1, 'max_range' => 2147483647,
        ]]);
    }

    private function verificationRequired(ResponseInterface $response): ResponseInterface
    {
        return $this->error($response, 403, 'verification_required', 'Get your organizer account verified to manage listings.');
    }

    private function conflict(ResponseInterface $response): ResponseInterface
    {
        return $this->error($response, 409, 'listing_changed', 'This listing changed or can no longer be updated. Refresh to see the latest status.');
    }

    private function error(ResponseInterface $response, int $status, string $code, string $message, array $fields = []): ResponseInterface
    {
        return $this->json($response, ['error' => array_filter([
            'code' => $code, 'message' => $message, 'fields' => $fields,
        ])], $status);
    }

    private function json(ResponseInterface $response, array $data, int $status = 200): ResponseInterface
    {
        return JsonResponse::write($response, $data, $status)->withHeader('Cache-Control', 'private, no-store');
    }

    private function repository(): EventManagementRepository
    {
        return new EventManagementRepository(Database::connect($this->database));
    }
}
