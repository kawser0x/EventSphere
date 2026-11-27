<?php

declare(strict_types=1);

namespace EventSphere\Auth;

use Firebase\JWT\JWK;
use Firebase\JWT\JWT;
use Firebase\JWT\Key;
use RuntimeException;
use stdClass;
use UnexpectedValueException;

final class JwtVerifier
{
    public function __construct(private readonly array $settings)
    {
    }

    public function verify(string $token): stdClass
    {
        $encodedHeader = explode('.', $token, 2)[0];
        $header = json_decode(JWT::urlsafeB64Decode($encodedHeader), true, flags: JSON_THROW_ON_ERROR);
        $kid = $header['kid'] ?? null;

        if (($header['alg'] ?? null) !== 'RS256' || !is_string($kid) || $kid === '' || strlen($kid) > 128) {
            throw new UnexpectedValueException('Invalid signing key header.');
        }

        $claims = JWT::decode($token, $this->key($kid));

        if (($claims->iss ?? null) !== $this->settings['issuer']
            || ($claims->aud ?? null) !== $this->settings['audience']
            || !is_int($claims->exp ?? null)
            || !is_string($claims->sub ?? null) || $claims->sub === ''
            || !is_string($claims->sid ?? null) || $claims->sid === ''
        ) {
            throw new UnexpectedValueException('Invalid access token claims.');
        }

        return $claims;
    }

    private function key(string $kid): Key
    {
        $url = $this->settings['jwks_url'];
        $file = $this->settings['cache_directory'] . '/jwks-' . hash('sha256', $url) . '.json';
        $modified = @filemtime($file);

        if ($modified !== false && time() - $modified < 300) {
            $cached = @file_get_contents($file);
            $cachedKeys = is_string($cached) ? json_decode($cached, true) : null;
            $matchingKey = $this->findKey($cachedKeys['keys'] ?? [], $kid);
            if ($matchingKey !== null) return $matchingKey;

            if (time() - $modified < 10) {
                throw new UnexpectedValueException('Unknown signing key.');
            }
        }

        $handle = curl_init($url);
        if ($handle === false) throw new RuntimeException('Could not initialize the JWKS request.');

        curl_setopt_array($handle, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_FOLLOWLOCATION => false,
            CURLOPT_PROTOCOLS => CURLPROTO_HTTP | CURLPROTO_HTTPS,
            CURLOPT_CONNECTTIMEOUT => 2,
            CURLOPT_TIMEOUT => 4,
            CURLOPT_HTTPHEADER => ['Accept: application/json'],
        ]);
        $raw = curl_exec($handle);
        $status = curl_getinfo($handle, CURLINFO_RESPONSE_CODE);
        curl_close($handle);

        $document = is_string($raw) && $status === 200 ? json_decode($raw, true) : null;
        if (!is_array($document['keys'] ?? null)) throw new RuntimeException('The JWKS endpoint is unavailable.');

        $this->cache($file, $raw);
        return $this->findKey($document['keys'], $kid) ?? throw new UnexpectedValueException('Unknown signing key.');
    }

    private function findKey(array $keys, string $kid): ?Key
    {
        foreach ($keys as $key) {
            if (($key['kid'] ?? null) === $kid && ($key['kty'] ?? null) === 'RSA' && ($key['alg'] ?? 'RS256') === 'RS256') {
                return JWK::parseKey($key, 'RS256');
            }
        }

        return null;
    }

    private function cache(string $file, string $json): void
    {
        $directory = dirname($file);
        if (!is_dir($directory) && !@mkdir($directory, 0700, true) && !is_dir($directory)) return;

        $temporary = @tempnam($directory, 'jwks-');
        if ($temporary === false) return;

        if (@file_put_contents($temporary, $json) === false || !@rename($temporary, $file)) {
            @unlink($temporary);
        }
    }
}
