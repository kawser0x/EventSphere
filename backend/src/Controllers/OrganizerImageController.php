<?php

declare(strict_types=1);

namespace EventSphere\Controllers;

use EventSphere\Database;
use EventSphere\Http\JsonResponse;
use EventSphere\Repositories\OrganizerImageRepository;
use EventSphere\UploadedImage;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;

final class OrganizerImageController
{
    public function __construct(private readonly array $database)
    {
    }

    public function upload(ServerRequestInterface $request, ResponseInterface $response, array $args): ResponseInterface
    {
        return $this->save($request, $response, 'organizer', $args['kind']);
    }

    public function uploadCustomerProfile(ServerRequestInterface $request, ResponseInterface $response): ResponseInterface
    {
        return $this->save($request, $response, 'user', 'profile');
    }

    private function save(ServerRequestInterface $request, ResponseInterface $response, string $role, string $kind): ResponseInterface
    {
        $response = $response->withHeader('Cache-Control', 'private, no-store');
        $image = UploadedImage::read($request->getUploadedFiles()['image'] ?? null);
        if ($image === null) {
            return JsonResponse::write($response, ['error' => ['code' => 'invalid_image', 'message' => UploadedImage::RULES]], 422);
        }
        $path = $this->repository()->replace($request->getAttribute('auth.user')['id'], $role, $kind, $image);
        if ($path === null) {
            return JsonResponse::write($response, ['error' => ['code' => 'forbidden', 'message' => 'This account can’t upload this image.']], 403);
        }

        return JsonResponse::write($response, ['data' => ['path' => $path]]);
    }

    public function preview(ServerRequestInterface $request, ResponseInterface $response, array $args): ResponseInterface
    {
        return $this->image($response, $this->repository()->owned($request->getAttribute('auth.user')['id'], $args['key']));
    }

    public function publishedLogo(ServerRequestInterface $request, ResponseInterface $response, array $args): ResponseInterface
    {
        return $this->image($response, $this->repository()->publishedLogo($args['slug'], $args['key']));
    }

    private function image(ResponseInterface $response, ?array $image): ResponseInterface
    {
        $response = $response->withHeader('Cache-Control', 'no-store');
        if ($image === null || !in_array($image['mime_type'], UploadedImage::TYPES, true)) {
            return JsonResponse::write($response, ['error' => ['code' => 'image_not_found', 'message' => 'Image not found.']], 404);
        }
        $response->getBody()->write($image['content']);

        return $response->withHeader('Content-Type', $image['mime_type'])
            ->withHeader('Content-Length', (string) strlen($image['content']));
    }

    private function repository(): OrganizerImageRepository
    {
        return new OrganizerImageRepository(Database::connect($this->database));
    }
}
