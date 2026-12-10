<?php

declare(strict_types=1);

namespace EventSphere\Controllers;

use EventSphere\Database;
use EventSphere\Http\JsonResponse;
use EventSphere\Repositories\EventCoverRepository;
use EventSphere\Repositories\EventManagementRepository;
use EventSphere\UploadedImage;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;

final class EventCoverController
{
    public function __construct(private readonly array $database)
    {
    }

    public function upload(ServerRequestInterface $request, ResponseInterface $response, array $args): ResponseInterface
    {
        $connection = Database::connect($this->database);
        $events = new EventManagementRepository($connection);
        $id = $args['id'];
        $actor = $request->getAttribute('auth.user');
        if ($events->find($actor, $id) === null) {
            return $this->error($response, 404, 'event_not_found', 'Listing not found.');
        }
        if ($actor['role'] !== 'admin' && !$events->canManage($actor['id'])) {
            return $this->error($response, 403, 'verification_required', 'Get your organizer account verified to manage listings.');
        }

        $body = (array) $request->getParsedBody();
        $revision = filter_var($body['revision'] ?? null, FILTER_VALIDATE_INT, ['options' => [
            'min_range' => 1, 'max_range' => 4294967295,
        ]]);
        if ($revision === false) {
            return $this->error($response, 422, 'invalid_revision', 'Reload the listing and try again.');
        }

        $image = UploadedImage::read($request->getUploadedFiles()['cover'] ?? null);
        if ($image === null) {
            return $this->error($response, 422, 'invalid_cover', UploadedImage::RULES);
        }

        if (!(new EventCoverRepository($connection))->replace($id, $actor, $revision, $image['mime_type'], $image['content'])) {
            return $this->error($response, 409, 'listing_changed', 'This listing changed or can no longer be updated. Refresh and try again.');
        }

        return JsonResponse::write($response, ['data' => $events->find($actor, $id)])
            ->withHeader('Cache-Control', 'private, no-store');
    }

    public function published(ServerRequestInterface $request, ResponseInterface $response, array $args): ResponseInterface
    {
        $cover = $this->repository()->published($args['slug'], $args['revision']);

        return $this->image($response, $cover);
    }

    public function preview(ServerRequestInterface $request, ResponseInterface $response, array $args): ResponseInterface
    {
        $cover = $this->repository()->preview($args['id'], $request->getAttribute('auth.user'));

        return $this->image($response, $cover);
    }

    private function image(ResponseInterface $response, ?array $cover): ResponseInterface
    {
        if ($cover === null || !in_array($cover['mime_type'], UploadedImage::TYPES, true)) {
            return $this->error($response, 404, 'cover_not_found', 'Cover image not found.');
        }
        $response->getBody()->write($cover['content']);

        return $response->withHeader('Content-Type', $cover['mime_type'])
            ->withHeader('Content-Length', (string) strlen($cover['content']))
            ->withHeader('Cache-Control', 'no-store');
    }

    private function error(ResponseInterface $response, int $status, string $code, string $message): ResponseInterface
    {
        return JsonResponse::write($response, ['error' => ['code' => $code, 'message' => $message]], $status)
            ->withHeader('Cache-Control', 'no-store');
    }

    private function repository(): EventCoverRepository
    {
        return new EventCoverRepository(Database::connect($this->database));
    }
}
