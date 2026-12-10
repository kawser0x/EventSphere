<?php

declare(strict_types=1);

use Phinx\Migration\AbstractMigration;

final class CreateBlogs extends AbstractMigration
{
    public function up(): void
    {
        $this->execute(<<<'SQL'
            CREATE TABLE IF NOT EXISTS blog_posts (
                id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
                author_id VARCHAR(36) NOT NULL,
                author_name VARCHAR(160) NOT NULL,
                title VARCHAR(160) NOT NULL,
                body TEXT NOT NULL,
                revision INT UNSIGNED NOT NULL DEFAULT 1,
                request_id CHAR(36) NULL,
                created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                UNIQUE KEY blog_post_request (author_id, request_id)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
            SQL);
        $this->execute(<<<'SQL'
            CREATE TABLE IF NOT EXISTS blog_comments (
                id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
                post_id BIGINT UNSIGNED NOT NULL,
                author_id VARCHAR(36) NOT NULL,
                author_name VARCHAR(160) NOT NULL,
                body TEXT NOT NULL,
                request_id CHAR(36) NULL,
                created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                UNIQUE KEY blog_comment_request (post_id, author_id, request_id),
                INDEX blog_comment_post (post_id, id),
                CONSTRAINT blog_comment_post_fk FOREIGN KEY (post_id) REFERENCES blog_posts(id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
            SQL);
    }

    public function down(): void
    {
        $this->table('blog_comments')->drop()->save();
        $this->table('blog_posts')->drop()->save();
    }
}
