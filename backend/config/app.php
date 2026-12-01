<?php

declare(strict_types=1);

use EventSphere\Http\JsonErrorRenderer;
use EventSphere\Middleware\CorsMiddleware;
use Slim\App;
use Slim\Factory\AppFactory;

return static function (array $settings): App {
    $app = AppFactory::create();

    $routes = require __DIR__ . '/routes.php';
    $routes($app, $settings);
    $app->addBodyParsingMiddleware();
    $app->addRoutingMiddleware();

    $errorHandler = $app->addErrorMiddleware(false, true, false)->getDefaultErrorHandler();
    $errorHandler->registerErrorRenderer('application/json', JsonErrorRenderer::class);
    $errorHandler->forceContentType('application/json');

    $app->add(new CorsMiddleware($app->getResponseFactory(), $settings['cors_allowed_origins']));

    return $app;
};
