<?php

declare(strict_types=1);

namespace EventSphere\Repositories;

use EventSphere\BlogConflict;
use EventSphere\Database;
use PDO;

final class BlogRepository
{
    public function __construct(private readonly PDO $connection)
    {
    }

    public function list(int $page, ?string $author = null): array
    {
        return Database::transaction($this->connection, function () use ($page, $author): array {
            $where = $author === null ? '' : ' WHERE p.author_id = ?';
            $parameters = $author === null ? [] : [$author];
            $count = $this->connection->prepare('SELECT COUNT(*) FROM blog_posts p' . $where);
            $count->execute($parameters);
            return $this->paginate(
                'SELECT p.id, p.author_name, p.title, LEFT(p.body, 241) AS excerpt, p.created_at,
                    (SELECT COUNT(*) FROM blog_comments c WHERE c.post_id = p.id) AS comment_count
                    FROM blog_posts p' . $where . ' ORDER BY p.id DESC',
                $parameters,
                (int) $count->fetchColumn(),
                $page,
                12,
            );
        });
    }

    public function authors(int $page): array
    {
        return Database::transaction($this->connection, function () use ($page): array {
            $counts = $this->connection->query('SELECT COUNT(*) AS posts, COUNT(DISTINCT author_id) AS authors FROM blog_posts')->fetch();
            $authors = $this->paginate(<<<'SQL'
                SELECT a.author_id AS id, p.author_name, a.post_count, p.id AS latest_post_id, p.title AS latest_post_title, p.created_at
                FROM (SELECT author_id, COUNT(*) AS post_count, MAX(id) AS latest_id FROM blog_posts GROUP BY author_id) a
                JOIN blog_posts p ON p.id = a.latest_id
                ORDER BY a.post_count DESC, a.author_id ASC
                SQL,
                [], (int) $counts['authors'], $page, 12,
            );

            return $authors + ['total_posts' => (int) $counts['posts']];
        });
    }

    public function detail(string $id, int $page): ?array
    {
        return Database::transaction($this->connection, function () use ($id, $page): ?array {
            $post = $this->connection->prepare('SELECT id, author_id, author_name, title, body, revision, created_at FROM blog_posts WHERE id = ?');
            $post->execute([$id]);
            $data = $post->fetch();
            if ($data === false) {
                return null;
            }

            $comments = $this->connection->prepare('SELECT COUNT(*) FROM blog_comments WHERE post_id = ?');
            $comments->execute([$id]);
            return ['data' => $this->format($data), 'comments' => $this->paginate(
                'SELECT id, author_name, body, created_at FROM blog_comments WHERE post_id = ? ORDER BY id DESC',
                [$id],
                (int) $comments->fetchColumn(),
                $page,
                20,
            )];
        });
    }

    public function create(array $actor, array $fields, ?string $requestId): array
    {
        $insert = $this->connection->prepare(<<<'SQL'
            INSERT INTO blog_posts (author_id, author_name, title, body, request_id) VALUES (?, ?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id)
            SQL);
        $insert->execute([$actor['id'], mb_substr($actor['name'], 0, 160), $fields['title'], $fields['body'], $requestId]);

        return ['id' => $this->connection->lastInsertId(), 'created' => $insert->rowCount() === 1];
    }

    public function change(string $id, array $actor, int $revision, ?array $fields): void
    {
        Database::transaction($this->connection, function () use ($id, $actor, $revision, $fields): void {
            $post = $this->lockPost($id);
            $mayModerate = $fields === null && $actor['role'] === 'admin';
            if ($post['author_id'] !== $actor['id'] && !$mayModerate) {
                throw new BlogConflict('blog_forbidden', 'You don’t have permission to change this post.', 403);
            }
            if ((int) $post['revision'] !== $revision) {
                throw new BlogConflict('blog_changed', 'This post changed. Refresh the page and try again.', 409);
            }
            if ($fields === null) {
                $this->connection->prepare('DELETE FROM blog_posts WHERE id = ?')->execute([$id]);
                return;
            }

            $this->connection->prepare('UPDATE blog_posts SET title = ?, body = ?, revision = revision + 1 WHERE id = ?')
                ->execute([$fields['title'], $fields['body'], $id]);
        });
    }

    public function comment(string $id, array $actor, string $body, ?string $requestId): array
    {
        return Database::transaction($this->connection, function () use ($id, $actor, $body, $requestId): array {
            $this->lockPost($id);
            $insert = $this->connection->prepare(<<<'SQL'
                INSERT INTO blog_comments (post_id, author_id, author_name, body, request_id) VALUES (?, ?, ?, ?, ?)
                ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id)
                SQL);
            $insert->execute([$id, $actor['id'], mb_substr($actor['name'], 0, 160), $body, $requestId]);

            return ['id' => $this->connection->lastInsertId(), 'created' => $insert->rowCount() === 1];
        });
    }

    private function lockPost(string $id): array
    {
        $query = $this->connection->prepare('SELECT author_id, revision FROM blog_posts WHERE id = ? FOR UPDATE');
        $query->execute([$id]);
        $post = $query->fetch();
        if ($post === false) {
            throw new BlogConflict('blog_not_found', 'Post not found.', 404);
        }
        return $post;
    }

    private function paginate(string $sql, array $parameters, int $total, int $page, int $perPage): array
    {
        $totalPages = max(1, (int) ceil($total / $perPage));
        $page = min($page, $totalPages);
        $query = $this->connection->prepare($sql . ' LIMIT ? OFFSET ?');
        foreach ($parameters as $index => $parameter) {
            $query->bindValue($index + 1, $parameter);
        }
        $query->bindValue(count($parameters) + 1, $perPage, PDO::PARAM_INT);
        $query->bindValue(count($parameters) + 2, ($page - 1) * $perPage, PDO::PARAM_INT);
        $query->execute();

        return [
            'data' => array_map($this->format(...), $query->fetchAll()),
            'meta' => ['page' => $page, 'per_page' => $perPage, 'total' => $total, 'total_pages' => $totalPages],
        ];
    }

    private function format(array $row): array
    {
        $row['id'] = (string) $row['id'];
        $row['created_at'] = str_replace(' ', 'T', $row['created_at']) . 'Z';
        foreach (['revision', 'comment_count', 'post_count'] as $field) {
            if (isset($row[$field])) $row[$field] = (int) $row[$field];
        }
        if (isset($row['latest_post_id'])) $row['latest_post_id'] = (string) $row['latest_post_id'];
        return $row;
    }
}
