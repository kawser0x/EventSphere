<?php

declare(strict_types=1);

use EventSphere\Auth\JwtVerifier;
use EventSphere\Controllers\EventController;
use EventSphere\Controllers\OrganizerController;
use EventSphere\Database;
use EventSphere\Http\JsonResponse;
use EventSphere\Market;
use EventSphere\Middleware\JwtAuthMiddleware;
use EventSphere\Middleware\RequireRole;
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

    $authenticate = new JwtAuthMiddleware(
        new JwtVerifier($settings['jwt']),
        $app->getResponseFactory(),
        $settings['database'],
    );

    $app->get('/api/v1/me', static function (
        ServerRequestInterface $request,
        ResponseInterface $response,
    ): ResponseInterface {
        return JsonResponse::write($response, ['data' => $request->getAttribute('auth.user')]);
    })->add($authenticate);

    $organizers = new OrganizerController($settings['database']);
    $organizerRole = new RequireRole('organizer');
    $app->get('/api/v1/organizer/application', [$organizers, 'application'])
        ->add($organizerRole)->add($authenticate);

    $app->get('/api/v1/admin/stats', static function (
        ServerRequestInterface $request,
        ResponseInterface $response,
    ) use ($settings): ResponseInterface {
        $counts = Database::connect($settings['database'])->query(<<<'SQL'
            SELECT
                (SELECT COUNT(*) FROM `user`) AS registered_users,
                (SELECT COUNT(*) FROM events WHERE status = 'pending') AS pending_events,
                (SELECT COUNT(*) FROM organizer_profiles WHERE verification_status = 'pending') AS pending_organizers
            SQL)->fetch();

        return JsonResponse::write($response, ['data' => array_map('intval', $counts)]);
    })->add(new RequireRole('admin'))->add($authenticate);
};
