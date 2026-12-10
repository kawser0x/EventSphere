<?php

declare(strict_types=1);

namespace EventSphere\Controllers;

use EventSphere\Database;
use EventSphere\Http\JsonResponse;
use EventSphere\Repositories\ReviewRepository;
use EventSphere\ReviewConflict;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;

final class ReviewController
{
    public function __construct(private readonly array $database)
    {
    }

    public function publicReviews(ServerRequestInterface $request, ResponseInterface $response, array $args): ResponseInterface
    {
        $page = $this->page($request);
        if ($page === false) {
            return $this->error($response, 422, 'validation_error', 'Enter a valid page number.');
        }
        $result = $this->repository()->publicForEvent($args['id'], $page);

        return $result === null
            ? $this->error($response, 404, 'event_not_found', 'Listing not found.')
            : $this->json($response, $result);
    }

    public function customerReviews(ServerRequestInterface $request, ResponseInterface $response): ResponseInterface
    {
        $page = $this->page($request);
        if ($page === false) {
            return $this->error($response, 422, 'validation_error', 'Enter a valid page number.');
        }

        return $this->json($response, $this->repository()->forCustomer($request->getAttribute('auth.user')['id'], $page));
    }

    public function booking(ServerRequestInterface $request, ResponseInterface $response, array $args): ResponseInterface
    {
        $booking = $this->repository()->booking($request->getAttribute('auth.user')['id'], $args['id']);

        return $booking === null
            ? $this->error($response, 404, 'booking_not_found', 'Booking not found.')
            : $this->json($response, ['data' => $booking]);
    }

    public function create(ServerRequestInterface $request, ResponseInterface $response): ResponseInterface
    {
        $body = (array) $request->getParsedBody();
        [$ratings, $comment, $errors] = $this->reviewFields($body);
        $booking = $body['booking_id'] ?? null;
        if ((!is_int($booking) && !is_string($booking)) || !preg_match('/\A[1-9][0-9]{0,19}\z/', (string) $booking)) {
            $errors['booking_id'] = 'Choose a completed booking.';
        }
        if ($errors !== []) {
            return $this->error($response, 422, 'validation_error', 'Check the review details.', $errors);
        }

        try {
            $review = $this->repository()->create($request->getAttribute('auth.user')['id'], (string) $booking, $ratings, $comment);
        } catch (ReviewConflict $error) {
            return $this->conflict($response, $error);
        }

        return $this->json($response, ['data' => $review], 201);
    }

    public function edit(ServerRequestInterface $request, ResponseInterface $response, array $args): ResponseInterface
    {
        $body = (array) $request->getParsedBody();
        [$ratings, $comment, $errors] = $this->reviewFields($body);
        $revision = $this->integer($body['revision'] ?? null, 4294967295);
        if ($revision === false) {
            $errors['revision'] = 'Reload the review and try again.';
        }
        if ($errors !== []) {
            return $this->error($response, 422, 'validation_error', 'Check the review details.', $errors);
        }

        try {
            $review = $this->repository()->edit(
                $request->getAttribute('auth.user')['id'], $args['id'], $revision, $ratings, $comment,
            );
        } catch (ReviewConflict $error) {
            return $this->conflict($response, $error);
        }

        return $this->json($response, ['data' => $review]);
    }

    public function remove(ServerRequestInterface $request, ResponseInterface $response, array $args): ResponseInterface
    {
        $body = (array) $request->getParsedBody();
        $revision = $this->integer($body['revision'] ?? null, 4294967295);
        if ($revision === false) {
            return $this->error($response, 422, 'validation_error', 'Reload the review and try again.');
        }

        try {
            $this->repository()->remove($request->getAttribute('auth.user')['id'], $args['id'], $revision);
        } catch (ReviewConflict $error) {
            return $this->conflict($response, $error);
        }

        return $this->json($response, ['data' => ['status' => 'removed']]);
    }

    public function queue(ServerRequestInterface $request, ResponseInterface $response): ResponseInterface
    {
        $page = $this->page($request);
        $status = $request->getQueryParams()['status'] ?? 'published';
        if ($page === false || !in_array($status, ['published', 'hidden'], true)) {
            return $this->error($response, 422, 'validation_error', 'Choose a valid review status and page.');
        }

        return $this->json($response, $this->repository()->moderationQueue($status, $page));
    }

    public function moderate(ServerRequestInterface $request, ResponseInterface $response, array $args): ResponseInterface
    {
        $body = (array) $request->getParsedBody();
        $status = $body['status'] ?? null;
        $reason = $body['reason'] ?? null;
        $revision = $this->integer($body['revision'] ?? null, 4294967295);
        if ($revision === false || !in_array($status, ['published', 'hidden'], true)) {
            return $this->error($response, 422, 'validation_error', 'Choose a valid review state and revision.');
        }
        if ($status === 'hidden' && (!$this->validText($reason, 500) || trim($reason) === '')) {
            return $this->error($response, 422, 'validation_error', 'Enter a moderation reason up to 500 characters.');
        }

        try {
            $this->repository()->moderate(
                $args['id'], $revision, $request->getAttribute('auth.user')['id'], $status,
                $status === 'hidden' ? trim($reason) : null,
            );
        } catch (ReviewConflict $error) {
            return $this->conflict($response, $error);
        }

        return $this->json($response, ['data' => ['status' => $status]]);
    }

    private function reviewFields(array $body): array
    {
        $ratings = [];
        $comment = $body['comment'] ?? '';
        $errors = [];
        foreach (ReviewRepository::RATING_FIELDS as $field) {
            $value = $this->integer($body[$field] ?? null, 5);
            if ($value === false) {
                $errors[$field] = 'Choose a rating from 1 to 5.';
            } else {
                $ratings[$field] = $value;
            }
        }
        if (!$this->validText($comment, 1000)) {
            $errors['comment'] = 'Enter a comment up to 1,000 characters.';
        }

        return [$ratings, is_string($comment) ? trim($comment) : '', $errors];
    }

    private function validText(mixed $value, int $limit): bool
    {
        return is_string($value) && mb_check_encoding($value, 'UTF-8')
            && mb_strlen($value, 'UTF-8') <= $limit && !preg_match('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/', $value);
    }

    private function page(ServerRequestInterface $request): int|false
    {
        return $this->integer($request->getQueryParams()['page'] ?? 1, 2147483647);
    }

    private function integer(mixed $value, int $max): int|false
    {
        return is_int($value) || is_string($value)
            ? filter_var($value, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1, 'max_range' => $max]])
            : false;
    }

    private function repository(): ReviewRepository
    {
        return new ReviewRepository(Database::connect($this->database));
    }

    private function conflict(ResponseInterface $response, ReviewConflict $error): ResponseInterface
    {
        return $this->error($response, $error->status, $error->errorCode, $error->getMessage());
    }

    private function error(ResponseInterface $response, int $status, string $code, string $message, array $fields = []): ResponseInterface
    {
        return $this->json($response, ['error' => array_filter(['code' => $code, 'message' => $message, 'fields' => $fields])], $status);
    }

    private function json(ResponseInterface $response, array $payload, int $status = 200): ResponseInterface
    {
        return JsonResponse::write($response, $payload, $status)->withHeader('Cache-Control', 'no-store');
    }
}
