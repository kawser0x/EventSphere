<?php

declare(strict_types=1);

namespace EventSphere\Controllers;

use DateTimeImmutable;
use EventSphere\BookingConflict;
use EventSphere\Database;
use EventSphere\Http\JsonResponse;
use EventSphere\Repositories\BookingRepository;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;

final class BookingController
{
    public function __construct(private readonly array $database)
    {
    }

    public function availability(ServerRequestInterface $request, ResponseInterface $response, array $args): ResponseInterface
    {
        $date = $request->getQueryParams()['date'] ?? null;
        if ($date !== null && !$this->validDate($date)) {
            return $this->error($response, 422, 'validation_error', 'Choose a valid date.');
        }
        $availability = $this->repository()->availability($args['id'], $date);
        if ($availability === null) {
            return $this->error($response, 404, 'event_not_found', 'Listing not found.');
        }

        return $this->json($response, ['data' => $availability]);
    }

    public function create(ServerRequestInterface $request, ResponseInterface $response): ResponseInterface
    {
        $body = (array) $request->getParsedBody();
        $eventId = $body['event_id'] ?? null;
        $date = $body['service_date'] ?? null;
        $requestId = $body['request_id'] ?? null;
        $revision = $body['revision'] ?? null;
        $quantity = $this->integer($body['quantity'] ?? null, 1000000);
        $errors = [];
        if ((!is_string($eventId) && !is_int($eventId)) || !preg_match('/\A[1-9][0-9]{0,19}\z/', (string) $eventId)) {
            $errors['event_id'] = 'Choose a listing.';
        }
        if ($quantity === false) {
            $errors['quantity'] = 'Enter a whole number of tickets or guests.';
        }
        if ($date !== null && !$this->validDate($date)) {
            $errors['service_date'] = 'Choose a valid date.';
        }
        if ($requestId !== null && (!is_string($requestId) || !preg_match('/\A[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\z/i', $requestId))) {
            $errors['request_id'] = 'Reload the form and try again.';
        }
        if ($revision !== null) {
            $revision = $this->integer($revision, 4294967295);
            if ($revision === false) {
                $errors['revision'] = 'Reload the listing and try again.';
            }
        }
        if ($errors !== []) {
            return $this->error($response, 422, 'validation_error', 'Check the booking details.', $errors);
        }

        try {
            $result = $this->repository()->create(
                $request->getAttribute('auth.user'), (string) $eventId, $quantity, $date, $requestId, $revision,
            );
        } catch (BookingConflict $error) {
            return $this->error($response, $error->status, $error->errorCode, $error->getMessage());
        }

        return $this->json($response, ['data' => $result['booking']], $result['created'] ? 201 : 200);
    }

    public function list(ServerRequestInterface $request, ResponseInterface $response): ResponseInterface
    {
        $filters = $request->getQueryParams();
        $page = $this->integer($filters['page'] ?? 1, 2147483647);
        $status = $filters['status'] ?? null;
        $search = $filters['q'] ?? '';
        if ($page === false) {
            return $this->error($response, 422, 'validation_error', 'Enter a valid page number.');
        }
        if ($status !== null && !in_array($status, BookingRepository::STATUSES, true)) {
            return $this->error($response, 422, 'validation_error', 'Choose a valid booking status.');
        }
        if (!is_string($search) || !mb_check_encoding($search, 'UTF-8') || mb_strlen(trim($search), 'UTF-8') > 120) {
            return $this->error($response, 422, 'validation_error', 'Search using up to 120 characters.');
        }

        return $this->json($response, $this->repository()->listFor($request->getAttribute('auth.user'), $page, $status, trim($search)));
    }

    public function dashboard(ServerRequestInterface $request, ResponseInterface $response): ResponseInterface
    {
        return $this->json($response, ['data' => $this->repository()->customerDashboard($request->getAttribute('auth.user')['id'])]);
    }

    public function adminCancel(ServerRequestInterface $request, ResponseInterface $response, array $args): ResponseInterface
    {
        $reason = ((array) $request->getParsedBody())['reason'] ?? null;
        if (!is_string($reason) || !mb_check_encoding($reason, 'UTF-8') || trim($reason) === ''
            || mb_strlen(trim($reason), 'UTF-8') > 500 || preg_match('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/', $reason)) {
            return $this->error($response, 422, 'validation_error', 'Enter a cancellation reason with 1 to 500 characters.');
        }
        try {
            $booking = $this->repository()->cancelByAdmin($args['id'], $request->getAttribute('auth.user')['id'], trim($reason));
        } catch (BookingConflict $error) {
            return $this->error($response, $error->status, $error->errorCode, $error->getMessage());
        }

        return $this->json($response, ['data' => $booking]);
    }

    public function transition(ServerRequestInterface $request, ResponseInterface $response, array $args): ResponseInterface
    {
        try {
            $booking = $this->repository()->transition($args['id'], $request->getAttribute('auth.user'), $args['action'] ?? 'cancel');
        } catch (BookingConflict $error) {
            return $this->error($response, $error->status, $error->errorCode, $error->getMessage());
        }

        return $this->json($response, ['data' => $booking]);
    }

    private function validDate(mixed $value): bool
    {
        if (!is_string($value) || !preg_match('/\A[0-9]{4}-[0-9]{2}-[0-9]{2}\z/', $value)) {
            return false;
        }

        $date = DateTimeImmutable::createFromFormat('!Y-m-d', $value);

        return $date !== false && $date->format('Y-m-d') === $value;
    }

    private function integer(mixed $value, int $max): int|false
    {
        return is_int($value) || is_string($value)
            ? filter_var($value, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1, 'max_range' => $max]])
            : false;
    }

    private function repository(): BookingRepository
    {
        return new BookingRepository(Database::connect($this->database));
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
