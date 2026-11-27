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
    ],
];
