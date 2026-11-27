<?php

declare(strict_types=1);

namespace EventSphere\Http;

use Slim\Exception\HttpException;
use Slim\Interfaces\ErrorRendererInterface;
use Throwable;

final class JsonErrorRenderer implements ErrorRendererInterface
{
    public function __invoke(Throwable $exception, bool $displayErrorDetails): string
    {
        $status = $exception instanceof HttpException ? $exception->getCode() : 500;
        [$code, $message] = match ($status) {
            400 => ['bad_request', 'The request is invalid.'],
            401 => ['unauthorized', 'Authentication is required.'],
            403 => ['forbidden', 'Access is denied.'],
            404 => ['not_found', 'The requested resource was not found.'],
            405 => ['method_not_allowed', 'This HTTP method is not allowed.'],
            default => ['internal_error', 'The request could not be completed.'],
        };

        return json_encode(['error' => ['code' => $code, 'message' => $message]], JSON_THROW_ON_ERROR);
    }
}
