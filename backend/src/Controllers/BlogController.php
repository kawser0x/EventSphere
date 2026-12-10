<?php

declare(strict_types=1);

namespace EventSphere\Controllers;

use EventSphere\BlogConflict;
use EventSphere\Database;
use EventSphere\Http\JsonResponse;
use EventSphere\Repositories\BlogRepository;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;

final class BlogController
{
    public function __construct(private readonly array $database)
    {
    }

    public function index(ServerRequestInterface $request, ResponseInterface $response): ResponseInterface
    {
        $page = $this->integer($request->getQueryParams()['page'] ?? 1, 2147483647);
        return $page === false
            ? $this->error($response, 422, 'validation_error', 'Choose a valid page.')
            : $this->json($response, $this->repository()->list($page));
    }

    public function show(ServerRequestInterface $request, ResponseInterface $response, array $args): ResponseInterface
    {
        $page = $this->integer($request->getQueryParams()['page'] ?? 1, 2147483647);
        if ($page === false) {
            return $this->error($response, 422, 'validation_error', 'Choose a valid comment page.');
        }

        $post = $this->repository()->detail($args['id'], $page);
        return $post === null
            ? $this->error($response, 404, 'blog_not_found', 'Post not found.')
            : $this->json($response, $post);
    }

    public function mine(ServerRequestInterface $request, ResponseInterface $response): ResponseInterface
    {
        $page = $this->integer($request->getQueryParams()['page'] ?? 1, 2147483647);
        return $page === false
            ? $this->error($response, 422, 'validation_error', 'Choose a valid page.')
            : $this->json($response, $this->repository()->list($page, $request->getAttribute('auth.user')['id']));
    }

    public function authors(ServerRequestInterface $request, ResponseInterface $response): ResponseInterface
    {
        $page = $this->integer($request->getQueryParams()['page'] ?? 1, 2147483647);
        return $page === false
            ? $this->error($response, 422, 'validation_error', 'Choose a valid page.')
            : $this->json($response, $this->repository()->authors($page));
    }

    public function create(ServerRequestInterface $request, ResponseInterface $response): ResponseInterface
    {
        $body = (array) $request->getParsedBody();
        [$fields, $errors] = $this->postFields($body);
        $requestId = $this->requestId($body);
        if ($requestId === false) {
            $errors['request_id'] = 'Reload the form and try again.';
        }
        if ($errors !== []) {
            return $this->error($response, 422, 'validation_error', 'Check the post details.', $errors);
        }

        $saved = $this->repository()->create($request->getAttribute('auth.user'), $fields, $requestId);
        return $this->created($response, $saved);
    }

    public function edit(ServerRequestInterface $request, ResponseInterface $response, array $args): ResponseInterface
    {
        $body = (array) $request->getParsedBody();
        [$fields, $errors] = $this->postFields($body);
        if ($errors !== []) {
            return $this->error($response, 422, 'validation_error', 'Check the post details.', $errors);
        }
        return $this->change($request, $response, $args['id'], $fields);
    }

    public function remove(ServerRequestInterface $request, ResponseInterface $response, array $args): ResponseInterface
    {
        return $this->change($request, $response, $args['id'], null);
    }

    public function comment(ServerRequestInterface $request, ResponseInterface $response, array $args): ResponseInterface
    {
        $body = (array) $request->getParsedBody();
        $text = $this->text($body['body'] ?? null, 2000);
        $requestId = $this->requestId($body);
        if ($text === null || $requestId === false) {
            return $this->error($response, 422, 'validation_error', 'Enter a comment of 1 to 2,000 characters.');
        }

        try {
            $saved = $this->repository()->comment($args['id'], $request->getAttribute('auth.user'), $text, $requestId);
        } catch (BlogConflict $error) {
            return $this->error($response, $error->status, $error->errorCode, $error->getMessage());
        }
        return $this->created($response, $saved);
    }

    private function change(ServerRequestInterface $request, ResponseInterface $response, string $id, ?array $fields): ResponseInterface
    {
        $revision = $this->integer(((array) $request->getParsedBody())['revision'] ?? null, 4294967295);
        if ($revision === false) {
            return $this->error($response, 422, 'validation_error', 'Reload the post and try again.');
        }

        try {
            $this->repository()->change($id, $request->getAttribute('auth.user'), $revision, $fields);
        } catch (BlogConflict $error) {
            return $this->error($response, $error->status, $error->errorCode, $error->getMessage());
        }

        return $this->json($response, ['data' => ['id' => $id]]);
    }

    private function postFields(array $body): array
    {
        $title = $this->text($body['title'] ?? null, 160);
        $text = $this->text($body['body'] ?? null, 12000);
        $errors = [];
        if ($title === null || preg_match('/[\r\n\t]/', $title)) {
            $errors['title'] = 'Enter a single-line title of 1 to 160 characters.';
        }
        if ($text === null) {
            $errors['body'] = 'Enter a post of 1 to 12,000 characters.';
        }
        return [['title' => $title, 'body' => $text], $errors];
    }

    private function text(mixed $value, int $limit): ?string
    {
        if (!is_string($value) || !mb_check_encoding($value, 'UTF-8')
            || mb_strlen($value, 'UTF-8') > $limit || preg_match('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/', $value)) {
            return null;
        }
        $text = trim($value);
        return $text === '' ? null : $text;
    }

    private function integer(mixed $value, int $max): int|false
    {
        return is_int($value) || is_string($value)
            ? filter_var($value, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1, 'max_range' => $max]])
            : false;
    }

    private function requestId(array $body): string|false|null
    {
        $value = $body['request_id'] ?? null;
        return $value === null || (is_string($value) && preg_match('/\A[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\z/i', $value)) ? $value : false;
    }

    private function repository(): BlogRepository
    {
        return new BlogRepository(Database::connect($this->database));
    }

    private function created(ResponseInterface $response, array $saved): ResponseInterface
    {
        return $this->json($response, ['data' => ['id' => $saved['id']]], $saved['created'] ? 201 : 200);
    }

    private function error(ResponseInterface $response, int $status, string $code, string $message, array $fields = []): ResponseInterface
    {
        return $this->json($response, ['error' => array_filter(['code' => $code, 'message' => $message, 'fields' => $fields])], $status);
    }

    private function json(ResponseInterface $response, array $payload, int $status = 200): ResponseInterface
    {
        return JsonResponse::write($response, $payload, $status)->withHeader('Cache-Control', 'no-store');
    }
}
