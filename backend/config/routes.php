<?php

declare(strict_types=1);

use EventSphere\Ai\GeminiClient;
use EventSphere\Auth\JwtVerifier;
use EventSphere\Controllers\BlogController;
use EventSphere\Controllers\BookingController;
use EventSphere\Controllers\EventController;
use EventSphere\Controllers\EventCoverController;
use EventSphere\Controllers\EventManagementController;
use EventSphere\Controllers\OrganizerAssistantController;
use EventSphere\Controllers\OrganizerController;
use EventSphere\Controllers\OrganizerImageController;
use EventSphere\Controllers\PublicOrganizerController;
use EventSphere\Controllers\RecommendationController;
use EventSphere\Controllers\ReviewController;
use EventSphere\Controllers\SavedEventController;
use EventSphere\Database;
use EventSphere\Http\JsonResponse;
use EventSphere\Market;
use EventSphere\Middleware\JwtAuthMiddleware;
use EventSphere\Middleware\RequireRole;
use EventSphere\OrganizerDocumentStorage;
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
    $covers = new EventCoverController($settings['database']);
    $bookings = new BookingController($settings['database']);
    $reviews = new ReviewController($settings['database']);
    $publicOrganizers = new PublicOrganizerController($settings['database']);
    $organizerImages = new OrganizerImageController($settings['database']);
    $eventId = '{id:[1-9][0-9]{0,19}}';
    $app->get('/api/v1/events', [$events, 'index']);
    $app->get('/api/v1/events/{id:[a-z0-9-]+}', [$events, 'show']);
    $app->get('/api/v1/events/{slug:[a-z0-9-]{1,140}}/cover/{revision:[1-9][0-9]{0,9}}', [$covers, 'published']);
    $app->get('/api/v1/events/' . $eventId . '/availability', [$bookings, 'availability']);
    $app->get('/api/v1/events/' . $eventId . '/reviews', [$reviews, 'publicReviews']);
    $app->get('/api/v1/organizers/{slug:[a-z0-9-]{1,140}}', [$publicOrganizers, 'show']);
    $app->get('/api/v1/organizers/{slug:[a-z0-9-]{1,140}}/logo/{key:[a-f0-9]{32}}', [$organizerImages, 'publishedLogo']);

    $authenticate = new JwtAuthMiddleware(
        new JwtVerifier($settings['jwt']),
        $app->getResponseFactory(),
        $settings['database'],
    );

    $blogs = new BlogController($settings['database']);
    $blogPath = '/api/v1/blogs/{id:[1-9][0-9]{0,19}}';
    $app->get('/api/v1/blogs', [$blogs, 'index']);
    $app->get('/api/v1/blogs/me', [$blogs, 'mine'])->add($authenticate);
    $app->get($blogPath, [$blogs, 'show']);
    $app->post('/api/v1/blogs', [$blogs, 'create'])->add($authenticate);
    $app->patch($blogPath, [$blogs, 'edit'])->add($authenticate);
    $app->delete($blogPath, [$blogs, 'remove'])->add($authenticate);
    $app->post($blogPath . '/comments', [$blogs, 'comment'])->add($authenticate);

    $app->get('/api/v1/me', static function (
        ServerRequestInterface $request,
        ResponseInterface $response,
    ): ResponseInterface {
        return JsonResponse::write($response, ['data' => $request->getAttribute('auth.user')]);
    })->add($authenticate);

    $customerRole = new RequireRole('user');
    $gemini = new GeminiClient($settings['gemini']['key'], $settings['gemini']['model']);
    $recommendations = new RecommendationController($settings['database'], $gemini);
    $app->post('/api/v1/ai/recommendations', [$recommendations, 'find'])->add($customerRole)->add($authenticate);
    $savedEvents = new SavedEventController($settings['database']);
    $app->post('/api/v1/bookings', [$bookings, 'create'])->add($customerRole)->add($authenticate);
    $app->get('/api/v1/bookings/me', [$bookings, 'list'])->add($customerRole)->add($authenticate);
    $app->get('/api/v1/customer/dashboard', [$bookings, 'dashboard'])->add($customerRole)->add($authenticate);
    $app->post('/api/v1/customer/profile/image', [$organizerImages, 'uploadCustomerProfile'])->add($customerRole)->add($authenticate);
    $app->patch('/api/v1/bookings/' . $eventId . '/cancel', [$bookings, 'transition'])->add($customerRole)->add($authenticate);
    $app->get('/api/v1/reviews/booking/' . $eventId, [$reviews, 'booking'])->add($customerRole)->add($authenticate);
    $app->get('/api/v1/reviews/me', [$reviews, 'customerReviews'])->add($customerRole)->add($authenticate);
    $app->post('/api/v1/reviews', [$reviews, 'create'])->add($customerRole)->add($authenticate);
    $app->patch('/api/v1/reviews/' . $eventId, [$reviews, 'edit'])->add($customerRole)->add($authenticate);
    $app->delete('/api/v1/reviews/' . $eventId, [$reviews, 'remove'])->add($customerRole)->add($authenticate);
    $app->get('/api/v1/saved-events', [$savedEvents, 'list'])->add($customerRole)->add($authenticate);
    $app->get('/api/v1/saved-events/' . $eventId, [$savedEvents, 'state'])->add($customerRole)->add($authenticate);
    $app->post('/api/v1/saved-events/' . $eventId, [$savedEvents, 'save'])->add($customerRole)->add($authenticate);
    $app->delete('/api/v1/saved-events/' . $eventId, [$savedEvents, 'remove'])->add($customerRole)->add($authenticate);

    $documents = $settings['organizer_documents'];
    $organizers = new OrganizerController(
        $settings['database'],
        new OrganizerDocumentStorage($documents['path'], $documents['secret']),
    );
    $organizerRole = new RequireRole('organizer');
    $assistant = new OrganizerAssistantController($settings['database'], $gemini);
    $app->post('/api/v1/ai/organizer-assistant', [$assistant, 'reply'])->add($organizerRole)->add($authenticate);
    $management = new EventManagementController($settings['database']);
    $app->get('/api/v1/organizer/bookings', [$bookings, 'list'])->add($organizerRole)->add($authenticate);
    $app->patch('/api/v1/organizer/bookings/' . $eventId . '/{action:confirm|reject|complete}', [$bookings, 'transition'])
        ->add($organizerRole)->add($authenticate);
    $app->get('/api/v1/organizer/events', [$management, 'listOwned'])->add($organizerRole)->add($authenticate);
    $app->post('/api/v1/organizer/events', [$management, 'create'])->add($organizerRole)->add($authenticate);
    $app->get('/api/v1/organizer/events/' . $eventId, [$management, 'show'])->add($organizerRole)->add($authenticate);
    $app->patch('/api/v1/organizer/events/' . $eventId, [$management, 'update'])->add($organizerRole)->add($authenticate);
    $app->delete('/api/v1/organizer/events/' . $eventId, [$management, 'cancel'])->add($organizerRole)->add($authenticate);
    $app->get('/api/v1/organizer/events/' . $eventId . '/cover', [$covers, 'preview'])->add($organizerRole)->add($authenticate);
    $app->post('/api/v1/organizer/events/' . $eventId . '/cover', [$covers, 'upload'])->add($organizerRole)->add($authenticate);
    $app->get('/api/v1/organizer/application', [$organizers, 'application'])
        ->add($organizerRole)->add($authenticate);
    $app->post('/api/v1/organizer/application', [$organizers, 'submit'])
        ->add($organizerRole)->add($authenticate);
    $app->patch('/api/v1/organizer/profile', [$organizers, 'updateProfile'])
        ->add($organizerRole)->add($authenticate);
    $app->post('/api/v1/organizer/images/{kind:logo|profile}', [$organizerImages, 'upload'])->add($organizerRole)->add($authenticate);
    $app->get('/api/v1/organizer/images/{key:[a-f0-9]{32}}', [$organizerImages, 'preview'])->add($authenticate);
    $app->get('/api/v1/organizer/dashboard', [$organizers, 'dashboard'])
        ->add($organizerRole)->add($authenticate);
    $app->get('/api/v1/organizer/documents/{id:[1-9][0-9]{0,19}}/url', [$organizers, 'documentUrl'])->add($authenticate);
    $app->get('/api/v1/files/{token:[a-f0-9.]+}', [$organizers, 'downloadDocument'])->add($authenticate);

    $adminRole = new RequireRole('admin');
    $app->get('/api/v1/admin/blogs/authors', [$blogs, 'authors'])->add($adminRole)->add($authenticate);
    $app->get('/api/v1/admin/bookings', [$bookings, 'list'])->add($adminRole)->add($authenticate);
    $app->patch('/api/v1/admin/bookings/' . $eventId . '/cancel', [$bookings, 'adminCancel'])->add($adminRole)->add($authenticate);
    $app->get('/api/v1/admin/reviews', [$reviews, 'queue'])->add($adminRole)->add($authenticate);
    $app->patch('/api/v1/admin/reviews/' . $eventId . '/status', [$reviews, 'moderate'])->add($adminRole)->add($authenticate);
    $app->get('/api/v1/admin/events', [$management, 'reviewQueue'])->add($adminRole)->add($authenticate);
    $app->get('/api/v1/admin/events/organizers', [$management, 'organizers'])->add($adminRole)->add($authenticate);
    $app->post('/api/v1/admin/events', [$management, 'create'])->add($adminRole)->add($authenticate);
    $app->get('/api/v1/admin/events/' . $eventId, [$management, 'show'])->add($adminRole)->add($authenticate);
    $app->put('/api/v1/admin/events/' . $eventId, [$management, 'update'])->add($adminRole)->add($authenticate);
    $app->delete('/api/v1/admin/events/' . $eventId, [$management, 'cancel'])->add($adminRole)->add($authenticate);
    $app->patch('/api/v1/admin/events/' . $eventId . '/status', [$management, 'review'])->add($adminRole)->add($authenticate);
    $app->get('/api/v1/admin/events/' . $eventId . '/cover', [$covers, 'preview'])->add($adminRole)->add($authenticate);
    $app->post('/api/v1/admin/events/' . $eventId . '/cover', [$covers, 'upload'])->add($adminRole)->add($authenticate);
    $app->get('/api/v1/admin/organizers', [$organizers, 'reviewQueue'])
        ->add($adminRole)->add($authenticate);
    $app->patch('/api/v1/admin/organizers/{id:[1-9][0-9]{0,19}}/status', [$organizers, 'review'])
        ->add($adminRole)->add($authenticate);

    $app->get('/api/v1/admin/stats', static function (
        ServerRequestInterface $request,
        ResponseInterface $response,
    ) use ($settings): ResponseInterface {
        $counts = Database::connect($settings['database'])->query(<<<'SQL'
            SELECT
                (SELECT COUNT(*) FROM `user`) AS registered_users,
                (SELECT COUNT(*) FROM events WHERE status = 'pending') AS pending_events,
                (SELECT COUNT(*) FROM organizer_profiles WHERE verification_status = 'pending') AS pending_organizers,
                (SELECT COUNT(*) FROM bookings) AS total_bookings,
                (SELECT COUNT(*) FROM reviews WHERE status = 'hidden') AS hidden_reviews
            SQL)->fetch();

        return JsonResponse::write($response, ['data' => array_map('intval', $counts)])->withHeader('Cache-Control', 'no-store');
    })->add($adminRole)->add($authenticate);
};
