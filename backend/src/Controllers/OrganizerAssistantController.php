<?php

declare(strict_types=1);

namespace EventSphere\Controllers;

use EventSphere\Ai\GeminiClient;
use EventSphere\Ai\OrganizerAssistant;
use EventSphere\Database;
use EventSphere\Http\JsonResponse;
use EventSphere\Repositories\RateLimitRepository;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;

final class OrganizerAssistantController
{
    public function __construct(private readonly array $database, private readonly GeminiClient $gemini)
    {
    }

    public function reply(ServerRequestInterface $request, ResponseInterface $response): ResponseInterface
    {
        $response = $response->withHeader('Cache-Control', 'no-store');
        $messages = $this->messages(((array) $request->getParsedBody())['messages'] ?? null);
        if ($messages === null) {
            return JsonResponse::write($response, ['error' => [
                'code' => 'validation_error', 'message' => 'Send a message of up to 800 characters about your event.',
            ]], 422);
        }

        $limit = new RateLimitRepository(Database::connect($this->database));
        $wait = $limit->consume($request->getAttribute('auth.user')['id'], 'organizer-assistant');
        if ($wait !== null) {
            $minutes = (int) ceil($wait / 60);
            return JsonResponse::write($response->withHeader('Retry-After', (string) $wait), ['error' => [
                'code' => 'rate_limited', 'message' => "You’ve reached the hourly organizer assistant limit. Try again in about $minutes min.",
            ]], 429);
        }

        return JsonResponse::write($response, (new OrganizerAssistant())->respond($messages, $this->gemini->generate(...)));
    }

    private function messages(mixed $input): ?array
    {
        if (!is_array($input) || !array_is_list($input) || count($input) > 7 || count($input) % 2 !== 1) {
            return null;
        }

        $messages = [];
        foreach ($input as $index => $turn) {
            $role = $index % 2 === 0 ? 'user' : 'assistant';
            $content = $turn['content'] ?? null;
            if (($turn['role'] ?? null) !== $role || !is_string($content) || !mb_check_encoding($content, 'UTF-8')
                || preg_match('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/', $content)) {
                return null;
            }

            $content = trim($content);
            if ($content === '' || mb_strlen($content, 'UTF-8') > ($role === 'user' ? 800 : 4000)) {
                return null;
            }
            $messages[] = ['role' => $role, 'content' => $content];
        }

        return $messages;
    }
}
