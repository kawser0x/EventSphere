<?php

declare(strict_types=1);

namespace EventSphere\Middleware;

use EventSphere\Http\JsonResponse;
use Psr\Http\Message\ResponseFactoryInterface;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;
use Psr\Http\Server\MiddlewareInterface;
use Psr\Http\Server\RequestHandlerInterface;

final class CorsMiddleware implements MiddlewareInterface
{
    private const ALLOWED_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];

    /** @param list<string> $allowedOrigins */
    public function __construct(
        private readonly ResponseFactoryInterface $responses,
        private readonly array $allowedOrigins,
    ) {
    }

    public function process(ServerRequestInterface $request, RequestHandlerInterface $handler): ResponseInterface
    {
        $origin = $request->getHeaderLine('Origin');
        $allowed = in_array($origin, $this->allowedOrigins, true);
        $requestedMethod = $request->getHeaderLine('Access-Control-Request-Method');

        if ($request->getMethod() === 'OPTIONS' && $origin !== '' && $requestedMethod !== '') {
            if (!$allowed || !in_array($requestedMethod, self::ALLOWED_METHODS, true)) {
                return JsonResponse::write($this->responses->createResponse(), [
                    'error' => ['code' => 'forbidden', 'message' => 'The CORS request is not allowed.'],
                ], 403)->withHeader('Vary', 'Origin, Access-Control-Request-Method');
            }

            return $this->responses->createResponse(204)
                ->withHeader('Vary', 'Origin, Access-Control-Request-Method')
                ->withHeader('Access-Control-Allow-Origin', $origin)
                ->withHeader('Access-Control-Allow-Methods', implode(', ', self::ALLOWED_METHODS))
                ->withHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
        }

        $response = $handler->handle($request)
            ->withAddedHeader('Vary', 'Origin')
            ->withHeader('X-Content-Type-Options', 'nosniff');

        return $allowed ? $response->withHeader('Access-Control-Allow-Origin', $origin) : $response;
    }
}
