<?php

declare(strict_types=1);

require dirname(__DIR__) . '/vendor/autoload.php';

$settings = require dirname(__DIR__) . '/config/settings.php';
$createApp = require dirname(__DIR__) . '/config/app.php';
$createApp($settings)->run();
