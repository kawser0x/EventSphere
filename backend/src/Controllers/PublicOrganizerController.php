<?php

declare(strict_types=1);

namespace EventSphere\Controllers;

use EventSphere\Database;
use EventSphere\Http\JsonResponse;
use EventSphere\Repositories\EventRepository;
use EventSphere\Repositories\OrganizerRepository;
use EventSphere\Repositories\ReviewRepository;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;
use Slim\Exception\HttpNotFoundException;

final class PublicOrganizerController
{
    public function __construct(private readonly array $database)
    {
    }

    public function show(ServerRequestInterface $request, ResponseInterface $response, array $args): ResponseInterface
    {
        $params = $request->getQueryParams();
        $pages = [];
        foreach (['event_page', 'review_page'] as $name) {
            $pages[$name] = filter_var($params[$name] ?? 1, FILTER_VALIDATE_INT, ['options' => [
                'min_range' => 1, 'max_range' => 2147483647,
            ]]);
            if ($pages[$name] === false) {
                return JsonResponse::write($response, ['error' => [
                    'code' => 'validation_error', 'message' => 'Choose a valid page number.',
                ]], 422);
            }
        }

        $connection = Database::connect($this->database);
        $lookup = $connection->prepare(<<<'SQL'
            SELECT o.id, o.slug, o.business_name, o.district, o.category_specialization, o.bio, i.image_key AS logo_key
            FROM organizer_profiles o LEFT JOIN organizer_images i ON i.user_id = o.user_id AND i.kind = 'logo'
            WHERE o.slug = ? AND o.verification_status = 'approved'
            SQL);
        $lookup->execute([$args['slug']]);
        $profile = $lookup->fetch();
        if ($profile === false) {
            throw new HttpNotFoundException($request);
        }

        $id = (string) $profile['id'];
        $profile['logo_path'] = $profile['logo_key'] === null ? null : 'organizers/' . $profile['slug'] . '/logo/' . $profile['logo_key'];
        unset($profile['id'], $profile['logo_key']);
        return JsonResponse::write($response, ['data' => [
            'profile' => OrganizerRepository::formatCategories($profile),
            'events' => (new EventRepository($connection))->paginate(['organizer_id' => $id], $pages['event_page'], 6),
            'reviews' => (new ReviewRepository($connection))->publicForOrganizer($id, $pages['review_page']),
        ]]);
    }
}
