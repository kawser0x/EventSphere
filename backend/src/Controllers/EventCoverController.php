<?php

declare(strict_types=1);

namespace EventSphere\Controllers;

use EventSphere\Database;
use EventSphere\Http\JsonResponse;
use EventSphere\Repositories\EventCoverRepository;
use EventSphere\Repositories\EventManagementRepository;
use finfo;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;
use Psr\Http\Message\UploadedFileInterface;

final class EventCoverController
{
    private const MAX_BYTES = 3 * 1024 * 1024;
    private const TYPES = ['image/jpeg', 'image/png', 'image/webp'];

    public function __construct(private readonly array $database)
    {
    }

    public function upload(ServerRequestInterface $request, ResponseInterface $response, array $args): ResponseInterface
    {
        $connection = Database::connect($this->database);
        $events = new EventManagementRepository($connection);
        $id = $args['id'];
        $owner = $request->getAttribute('auth.user')['id'];
        if ($events->owned($owner, $id) === null) {
            return $this->error($response, 404, 'event_not_found', 'Listing not found.');
        }
        if (!$events->canManage($owner)) {
            return $this->error($response, 403, 'verification_required', 'Get your organizer account verified to manage listings.');
        }

        $body = (array) $request->getParsedBody();
        $revision = filter_var($body['revision'] ?? null, FILTER_VALIDATE_INT, ['options' => [
            'min_range' => 1, 'max_range' => 4294967295,
        ]]);
        if ($revision === false) {
            return $this->error($response, 422, 'invalid_revision', 'Reload the listing and try again.');
        }

        $file = $request->getUploadedFiles()['cover'] ?? null;
        if (!$file instanceof UploadedFileInterface || $file->getError() !== UPLOAD_ERR_OK
            || !is_int($file->getSize()) || $file->getSize() < 1 || $file->getSize() > self::MAX_BYTES) {
            return $this->invalidFile($response);
        }

        $stream = $file->getStream();
        try {
            $bytes = $stream->getContents();
        } finally {
            $stream->close();
        }
        if (strlen($bytes) !== $file->getSize()) {
            return $this->invalidFile($response);
        }
        $mime = (new finfo(FILEINFO_MIME_TYPE))->buffer($bytes);
        $size = @getimagesizefromstring($bytes);
        if (!in_array($mime, self::TYPES, true) || $size === false || $mime !== $size['mime']
            || $size[0] < 1 || $size[1] < 1 || $size[0] > 6000 || $size[1] > 6000 || $size[0] * $size[1] > 24000000) {
            return $this->invalidFile($response);
        }

        if (!(new EventCoverRepository($connection))->replace($id, $owner, $revision, $mime, $bytes)) {
            return $this->error($response, 409, 'listing_changed', 'This listing changed or can no longer be updated. Refresh and try again.');
        }

        return JsonResponse::write($response, ['data' => $events->owned($owner, $id)])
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
        if ($cover === null || !in_array($cover['mime_type'], self::TYPES, true)) {
            return $this->error($response, 404, 'cover_not_found', 'Cover image not found.');
        }
        $response->getBody()->write($cover['content']);

        return $response->withHeader('Content-Type', $cover['mime_type'])
            ->withHeader('Content-Length', (string) strlen($cover['content']))
            ->withHeader('Cache-Control', 'no-store');
    }

    private function invalidFile(ResponseInterface $response): ResponseInterface
    {
        return $this->error($response, 422, 'invalid_cover', 'Choose a JPEG, PNG, or WebP image up to 3 MB and 24 megapixels, with sides no longer than 6000 pixels.');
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
