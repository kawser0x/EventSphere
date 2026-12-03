<?php

declare(strict_types=1);

namespace EventSphere\Controllers;

use EventSphere\Database;
use EventSphere\Http\JsonResponse;
use EventSphere\Repositories\SavedEventRepository;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;

final class SavedEventController
{
    public function __construct(private readonly array $database)
    {
    }

    public function list(ServerRequestInterface $request, ResponseInterface $response): ResponseInterface
    {
        $page = filter_var($request->getQueryParams()['page'] ?? 1, FILTER_VALIDATE_INT, ['options' => [
            'min_range' => 1, 'max_range' => 2147483647,
        ]]);
        if ($page === false) {
            return $this->json($response, ['error' => ['code' => 'validation_error', 'message' => 'Enter a valid page number.']], 422);
        }

        return $this->json($response, $this->repository()->list($request->getAttribute('auth.user')['id'], $page));
    }

    public function state(ServerRequestInterface $request, ResponseInterface $response, array $args): ResponseInterface
    {
        $saved = $this->repository()->contains($request->getAttribute('auth.user')['id'], $args['id']);

        return $this->json($response, ['data' => ['saved' => $saved]]);
    }

    public function save(ServerRequestInterface $request, ResponseInterface $response, array $args): ResponseInterface
    {
        if (!$this->repository()->save($request->getAttribute('auth.user')['id'], $args['id'])) {
            return $this->json($response, ['error' => ['code' => 'event_not_found', 'message' => 'Listing not found.']], 404);
        }

        return $this->json($response, ['data' => ['saved' => true]]);
    }

    public function remove(ServerRequestInterface $request, ResponseInterface $response, array $args): ResponseInterface
    {
        $this->repository()->remove($request->getAttribute('auth.user')['id'], $args['id']);

        return $this->json($response, ['data' => ['saved' => false]]);
    }

    private function repository(): SavedEventRepository
    {
        return new SavedEventRepository(Database::connect($this->database));
    }

    private function json(ResponseInterface $response, array $payload, int $status = 200): ResponseInterface
    {
        return JsonResponse::write($response, $payload, $status)->withHeader('Cache-Control', 'no-store');
    }
}
