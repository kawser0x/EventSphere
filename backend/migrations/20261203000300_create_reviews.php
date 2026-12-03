<?php

declare(strict_types=1);

use Phinx\Migration\AbstractMigration;

final class CreateReviews extends AbstractMigration
{
    public function up(): void
    {
        $this->execute(<<<'SQL'
            CREATE TABLE reviews (
                id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
                booking_id BIGINT UNSIGNED NOT NULL UNIQUE,
                rating TINYINT UNSIGNED NULL,
                comment VARCHAR(1000) NOT NULL DEFAULT '',
                status ENUM('published', 'hidden', 'removed') NOT NULL DEFAULT 'published',
                revision INT UNSIGNED NOT NULL DEFAULT 1,
                moderator_id VARCHAR(36) NULL,
                moderation_reason VARCHAR(500) NULL,
                moderated_at DATETIME NULL,
                created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                CONSTRAINT reviews_booking_fk FOREIGN KEY (booking_id) REFERENCES bookings(id),
                CONSTRAINT reviews_rating_range CHECK (
                    (status = 'removed' AND rating IS NULL)
                    OR (status <> 'removed' AND rating IS NOT NULL AND rating BETWEEN 1 AND 5)
                ),
                INDEX reviews_moderation_queue (status, id)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
            SQL);
    }

    public function down(): void
    {
        $this->table('reviews')->drop()->save();
    }
}
