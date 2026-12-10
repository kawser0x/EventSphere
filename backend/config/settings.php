<?php

declare(strict_types=1);

use Dotenv\Dotenv;

Dotenv::createImmutable(dirname(__DIR__))->safeLoad();

$env = static function (string $name, string $default): string {
    $processValue = getenv($name);
    $value = $processValue !== false ? $processValue : ($_ENV[$name] ?? $_SERVER[$name] ?? $default);

    return is_string($value) ? $value : $default;
};

return [
    'cors_allowed_origins' => array_values(array_filter(array_map(
        'trim',
        explode(',', $env('CORS_ALLOWED_ORIGINS', 'http://localhost:3000,http://127.0.0.1:3000')),
    ))),
    'database' => [
        'host' => $env('DB_HOST', '127.0.0.1'),
        'port' => $env('DB_PORT', '3306'),
        'name' => $env('DB_NAME', 'eventsphere'),
        'user' => $env('DB_USER', 'eventsphere'),
        'pass' => $env('DB_PASS', ''),
        'ssl_ca_file' => $env('DB_SSL_CA_FILE', ''),
    ],
    'jwt' => [
        'issuer' => $env('JWT_ISSUER', 'http://localhost:3000'),
        'audience' => $env('JWT_AUDIENCE', 'eventsphere-api'),
        'jwks_url' => $env('JWKS_URL', 'http://127.0.0.1:3000/api/auth/jwks'),
        'cache_directory' => dirname(__DIR__) . '/storage/cache',
    ],
    'organizer_documents' => [
        'path' => $env('PRIVATE_STORAGE_PATH', dirname(__DIR__) . '/storage/private'),
        'secret' => $env('FILE_SIGNING_SECRET', ''),
    ],
    'gemini' => [
        'key' => trim($env('GEMINI_API_KEY', '')),
        'model' => trim($env('GEMINI_MODEL', 'gemini-3.1-flash-lite')),
    ],
];
