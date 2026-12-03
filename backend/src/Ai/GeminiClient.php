<?php

declare(strict_types=1);

namespace EventSphere\Ai;

use JsonException;

final class GeminiClient
{
    public function __construct(private readonly string $key, private readonly string $model)
    {
    }

    public function generate(string $instruction, array $input, array $schema): ?array
    {
        if ($this->key === '' || preg_match('/[\r\n]/', $this->key) || !preg_match('/\A[a-zA-Z0-9.-]+\z/', $this->model)) {
            return null;
        }

        $request = curl_init('https://generativelanguage.googleapis.com/v1beta/models/' . $this->model . ':generateContent');
        $body = '';
        try {
            curl_setopt_array($request, [
                CURLOPT_POST => true,
                CURLOPT_CONNECTTIMEOUT_MS => 2000,
                CURLOPT_TIMEOUT_MS => 7000,
                CURLOPT_HTTPHEADER => ['Content-Type: application/json', 'x-goog-api-key: ' . $this->key],
                CURLOPT_POSTFIELDS => json_encode([
                    'systemInstruction' => ['parts' => [['text' => $instruction]]],
                    'contents' => [['role' => 'user', 'parts' => [['text' => json_encode($input, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE)]]]],
                    'generationConfig' => [
                        'responseMimeType' => 'application/json',
                        'responseJsonSchema' => $schema,
                        'maxOutputTokens' => 1800,
                    ],
                ], JSON_THROW_ON_ERROR),
                CURLOPT_WRITEFUNCTION => static function ($handle, string $chunk) use (&$body): int {
                    if (strlen($body) + strlen($chunk) > 65536) {
                        return 0;
                    }
                    $body .= $chunk;

                    return strlen($chunk);
                },
            ]);
            if (curl_exec($request) === false || curl_getinfo($request, CURLINFO_RESPONSE_CODE) !== 200) {
                return null;
            }
            $payload = json_decode($body, true, 32, JSON_THROW_ON_ERROR);
            $candidate = $payload['candidates'][0] ?? null;
            $parts = $candidate['content']['parts'] ?? null;
            if (($candidate['finishReason'] ?? null) !== 'STOP' || !is_array($parts)) {
                return null;
            }
            $content = '';
            foreach ($parts as $part) {
                if (empty($part['thought']) && is_string($part['text'] ?? null)) {
                    $content .= $part['text'];
                }
            }
            $decoded = json_decode($content, true, 16, JSON_THROW_ON_ERROR);

            return is_array($decoded) ? $decoded : null;
        } catch (JsonException) {
            return null;
        } finally {
            curl_close($request);
        }
    }
}
