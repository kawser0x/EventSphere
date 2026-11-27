<?php

declare(strict_types=1);

use EventSphere\Controllers\EventController;
use EventSphere\Http\JsonResponse;
use EventSphere\Market;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;
use Slim\App;

return static function (App $app, array $settings): void {
    $app->get('/api/v1/health', static function (
        ServerRequestInterface $request,
        ResponseInterface $response,
    ): ResponseInterface {
        return JsonResponse::write($response, [
            'data' => [
                'status' => 'ok',
                'country_code' => Market::COUNTRY_CODE,
                'currency' => Market::CURRENCY,
                'time_zone' => Market::TIME_ZONE,
            ],
        ]);
    });

    $events = new EventController($settings['database']);
    $app->get('/api/v1/events', [$events, 'index']);
    $app->get('/api/v1/events/{id:[a-z0-9-]+}', [$events, 'show']);
};
