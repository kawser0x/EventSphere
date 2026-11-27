<?php

declare(strict_types=1);

use EventSphere\Http\JsonResponse;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;
use Slim\App;

return static function (App $app): void {
    $app->get('/api/v1/health', static function (
        ServerRequestInterface $request,
        ResponseInterface $response,
    ): ResponseInterface {
        return JsonResponse::write($response, [
            'data' => [
                'status' => 'ok',
                'country_code' => 'BD',
                'currency' => 'BDT',
                'time_zone' => 'Asia/Dhaka',
            ],
        ]);
    });
};
