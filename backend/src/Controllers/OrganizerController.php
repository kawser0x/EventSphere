<?php

declare(strict_types=1);

namespace EventSphere\Controllers;

use EventSphere\Database;
use EventSphere\Http\JsonResponse;
use EventSphere\Market;
use EventSphere\Repositories\OrganizerRepository;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;

final class OrganizerController
{
    public function __construct(private readonly array $database)
    {
    }

    public function application(ServerRequestInterface $request, ResponseInterface $response): ResponseInterface
    {
        $user = $request->getAttribute('auth.user');

        return JsonResponse::write($response, [
            'data' => $this->repository()->application($user['id']),
            'meta' => ['districts' => Market::DISTRICTS],
        ])
            ->withHeader('Cache-Control', 'private, no-store');
    }

    private function repository(): OrganizerRepository
    {
        return new OrganizerRepository(Database::connect($this->database));
    }
}
