<?php

declare(strict_types=1);

use EventSphere\Database;

require_once __DIR__ . '/vendor/autoload.php';

$settings = require __DIR__ . '/config/settings.php';

return [
    'paths' => [
        'migrations' => __DIR__ . '/migrations',
        'seeds' => __DIR__ . '/seeds',
    ],
    'environments' => [
        'default_environment' => 'app',
        'app' => [
            'adapter' => 'mysql',
            'name' => $settings['database']['name'],
            'connection' => Database::connect($settings['database']),
        ],
    ],
];
