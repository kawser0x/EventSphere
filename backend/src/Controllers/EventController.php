<?php

declare(strict_types=1);

namespace EventSphere\Controllers;

use DateTimeImmutable;
use DateTimeZone;
use EventSphere\Database;
use EventSphere\Http\JsonResponse;
use EventSphere\Market;
use EventSphere\Repositories\EventRepository;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;
use Slim\Exception\HttpNotFoundException;

final class EventController
{
    public function __construct(private readonly array $database)
    {
    }

    public function index(ServerRequestInterface $request, ResponseInterface $response): ResponseInterface
    {
        $params = $request->getQueryParams();
        $fields = [];
        $filters = [];

        foreach (['q' => 120, 'category' => 16, 'location' => 160, 'max_price' => 13, 'featured' => 1] as $name => $limit) {
            $value = $params[$name] ?? '';
            if (!is_string($value) || !mb_check_encoding($value, 'UTF-8') || mb_strlen($value, 'UTF-8') > $limit) {
                $fields[$name] = sprintf('Use text with at most %d characters.', $limit);
            } elseif (trim($value) !== '') {
                $filters[$name] = trim($value);
            }
        }

        if (isset($filters['category']) && !in_array($filters['category'], Market::EVENT_CATEGORIES, true)) {
            $fields['category'] = 'Choose a supported event category.';
        }

        if (isset($filters['max_price']) && !preg_match('/\A[0-9]{1,10}(?:\.[0-9]{1,2})?\z/', $filters['max_price'])) {
            $fields['max_price'] = 'Enter a non-negative BDT amount with up to two decimal places.';
        }

        if (isset($filters['featured']) && $filters['featured'] !== '1') {
            $fields['featured'] = 'Use 1 to show featured events.';
        }

        $zone = new DateTimeZone(Market::TIME_ZONE);
        $dates = [];
        foreach (['date_from', 'date_to'] as $name) {
            $value = $params[$name] ?? '';
            if ($value === '') {
                continue;
            }
            $date = is_string($value) && preg_match('/\A[0-9]{4}-[0-9]{2}-[0-9]{2}\z/', $value)
                ? DateTimeImmutable::createFromFormat('!Y-m-d', $value, $zone) : false;
            if ($date === false || (int) $date->format('Y') < 1000 || $date->format('Y-m-d') !== $value) {
                $fields[$name] = 'Enter a valid Bangladesh calendar date.';
            } else {
                $dates[$name] = $date;
            }
        }
        if (isset($dates['date_from'], $dates['date_to']) && $dates['date_from'] > $dates['date_to']) {
            $fields['date_to'] = 'Choose an end date on or after the start date.';
        }
        $utc = new DateTimeZone('UTC');
        if (isset($dates['date_from'])) {
            $filters['date_from_utc'] = $dates['date_from']->setTimezone($utc)->format('Y-m-d H:i:s');
        }
        if (isset($dates['date_to'])) {
            // An inclusive Dhaka end date is the next Bangladeshi midnight, exclusive.
            $filters['date_to_utc'] = $dates['date_to']->modify('+1 day')->setTimezone($utc)->format('Y-m-d H:i:s');
            $filters['service_start'] = max(
                Market::nextServiceDay()->format('Y-m-d'),
                isset($dates['date_from']) ? $dates['date_from']->format('Y-m-d') : '',
            );
            $filters['service_end'] = $dates['date_to']->format('Y-m-d');
        }

        foreach (['group_size' => 1000000, 'min_rating' => 5] as $name => $max) {
            if (($params[$name] ?? '') !== '') {
                $filters[$name] = $this->positiveInt($params, $name, 1, $max, $fields);
            }
        }
        $sort = $params['sort'] ?? 'date_asc';
        if (!is_string($sort) || !array_key_exists($sort, EventRepository::SORTS)) {
            $fields['sort'] = 'Choose a supported sort order.';
        } else {
            $filters['sort'] = $sort;
        }

        $page = $this->positiveInt($params, 'page', 1, 2147483647, $fields);
        $perPage = $this->positiveInt($params, 'per_page', 12, 50, $fields);

        if ($fields !== []) {
            return JsonResponse::write($response, ['error' => [
                'code' => 'validation_error',
                'message' => 'Correct the event filters and try again.',
                'fields' => $fields,
            ]], 422);
        }

        return JsonResponse::write($response, $this->repository()->paginate($filters, $page, $perPage));
    }

    public function show(
        ServerRequestInterface $request,
        ResponseInterface $response,
        array $args,
    ): ResponseInterface {
        $id = $args['id'];
        if (strlen($id) > 140) {
            throw new HttpNotFoundException($request);
        }

        $event = $this->repository()->find($id);
        if ($event === null) {
            throw new HttpNotFoundException($request);
        }

        return JsonResponse::write($response, ['data' => $event]);
    }

    private function positiveInt(array $params, string $name, int $default, int $max, array &$fields): int
    {
        $value = filter_var($params[$name] ?? $default, FILTER_VALIDATE_INT, ['options' => [
            'min_range' => 1,
            'max_range' => $max,
        ]]);

        if ($value === false) {
            $fields[$name] = sprintf('Enter an integer between 1 and %d.', $max);
            return $default;
        }

        return $value;
    }

    private function repository(): EventRepository
    {
        return new EventRepository(Database::connect($this->database));
    }
}
