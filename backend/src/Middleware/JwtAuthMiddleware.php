<?php

declare(strict_types=1);

namespace EventSphere\Middleware;

use DateTimeImmutable;
use DateTimeZone;
use DomainException;
use EventSphere\Auth\JwtVerifier;
use EventSphere\Database;
use EventSphere\Http\JsonResponse;
use JsonException;
use Psr\Http\Message\ResponseFactoryInterface;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;
use Psr\Http\Server\MiddlewareInterface;
use Psr\Http\Server\RequestHandlerInterface;
use RuntimeException;
use UnexpectedValueException;

final class JwtAuthMiddleware implements MiddlewareInterface
{
    public function __construct(
        private readonly JwtVerifier $verifier,
        private readonly ResponseFactoryInterface $responses,
        private readonly array $database,
    ) {
    }

    public function process(ServerRequestInterface $request, RequestHandlerInterface $handler): ResponseInterface
    {
        $header = $request->getHeaderLine('Authorization');
        if (strlen($header) > 8192 || !preg_match('/\ABearer ([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)\z/i', $header, $match)) {
            return $this->unauthorized();
        }

        try {
            $claims = $this->verifier->verify($match[1]);
        } catch (UnexpectedValueException | DomainException | JsonException) {
            return $this->unauthorized();
        } catch (RuntimeException $error) {
            error_log($error->getMessage());
            return JsonResponse::write($this->responses->createResponse(), ['error' => [
                'code' => 'auth_unavailable', 'message' => 'Authentication is temporarily unavailable.',
            ]], 503);
        }

        $query = Database::connect($this->database)->prepare(<<<'SQL'
            SELECT u.id, u.name, u.email, u.role, u.banned, u.banExpires, (s.id IS NOT NULL) AS session_active
            FROM `user` u
            LEFT JOIN `session` s ON s.userId = u.id AND s.id = :session AND s.expiresAt > UTC_TIMESTAMP()
            WHERE u.id = :user
            SQL);
        $query->execute(['session' => $claims->sid, 'user' => $claims->sub]);
        $user = $query->fetch();
        if ($user === false) return $this->unauthorized();

        $banned = (bool) $user['banned'] && ($user['banExpires'] === null ||
            new DateTimeImmutable($user['banExpires'], new DateTimeZone('UTC')) > new DateTimeImmutable('now'));
        $role = $user['role'] ?? 'user';
        if ($banned || !in_array($role, ['user', 'organizer', 'admin'], true)) {
            return JsonResponse::write($this->responses->createResponse(), ['error' => [
                'code' => 'forbidden', 'message' => 'Access is denied.',
            ]], 403);
        }

        if (!$user['session_active']) return $this->unauthorized();

        return $handler->handle($request->withAttribute('auth.user', [
            'id' => $user['id'], 'name' => $user['name'], 'email' => $user['email'], 'role' => $role,
        ]));
    }

    private function unauthorized(): ResponseInterface
    {
        return JsonResponse::write($this->responses->createResponse(), ['error' => [
            'code' => 'unauthorized', 'message' => 'A valid access token is required.',
        ]], 401)->withHeader('WWW-Authenticate', 'Bearer');
    }
}
