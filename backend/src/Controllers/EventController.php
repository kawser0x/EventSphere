<?php

declare(strict_types=1);

namespace EventSphere\Controllers;

use EventSphere\Database;
use EventSphere\Http\JsonResponse;
use EventSphere\Repositories\EventRepository;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;
use Slim\Exception\HttpNotFoundException;

final class EventController
{
    private const CATEGORIES = ['birthday', 'wedding', 'concert', 'corporate', 'cultural', 'others'];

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

        if (isset($filters['category']) && !in_array($filters['category'], self::CATEGORIES, true)) {
            $fields['category'] = 'Choose a supported event category.';
        }

        if (isset($filters['max_price']) && !preg_match('/\A[0-9]{1,10}(?:\.[0-9]{1,2})?\z/', $filters['max_price'])) {
            $fields['max_price'] = 'Enter a non-negative BDT amount with up to two decimal places.';
        }

        if (isset($filters['featured']) && $filters['featured'] !== '1') {
            $fields['featured'] = 'Use 1 to show featured events.';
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
