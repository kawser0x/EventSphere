<?php

declare(strict_types=1);

namespace EventSphere\Middleware;

use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;
use Psr\Http\Server\MiddlewareInterface;
use Psr\Http\Server\RequestHandlerInterface;
use Slim\Exception\HttpForbiddenException;

final class RequireRole implements MiddlewareInterface
{
    public function __construct(private readonly string $role)
    {
    }

    public function process(ServerRequestInterface $request, RequestHandlerInterface $handler): ResponseInterface
    {
        $user = $request->getAttribute('auth.user');
        if (($user['role'] ?? null) !== $this->role) throw new HttpForbiddenException($request);

        return $handler->handle($request);
    }
}
