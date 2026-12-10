<?php

declare(strict_types=1);

use EventSphere\Database;

if (getenv('DB_CREATE_SCHEMA') !== '1') {
    return;
}

require dirname(__DIR__) . '/vendor/autoload.php';

$settings = (require dirname(__DIR__) . '/config/settings.php')['database'];
$schema = $settings['name'];
if (preg_match('/\A[A-Za-z0-9_]{1,64}\z/', $schema) !== 1) {
    throw new RuntimeException('DB_NAME must contain 1–64 letters, digits, or underscores.');
}

$settings['name'] = '';
Database::connect($settings)->exec(
    "CREATE DATABASE IF NOT EXISTS `$schema` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
);
