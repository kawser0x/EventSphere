<?php

declare(strict_types=1);

use Phinx\Migration\AbstractMigration;

final class CreateEventCatalog extends AbstractMigration
{
    public function up(): void
    {
        $this->execute(<<<'SQL'
            CREATE TABLE organizer_profiles (
                id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
                user_id VARCHAR(36) NULL UNIQUE,
                slug VARCHAR(140) NOT NULL UNIQUE,
                business_name VARCHAR(140) NOT NULL,
                verification_status ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
                created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
            SQL);

        $this->execute(<<<'SQL'
            CREATE TABLE events (
                id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
                organizer_id BIGINT UNSIGNED NOT NULL,
                slug VARCHAR(140) NOT NULL UNIQUE,
                title VARCHAR(160) NOT NULL,
                description TEXT NOT NULL,
                category ENUM('birthday', 'wedding', 'concert', 'corporate', 'cultural', 'others') NOT NULL,
                type ENUM('ticketed', 'service') NOT NULL,
                event_date DATETIME NOT NULL,
                venue VARCHAR(160) NOT NULL,
                district VARCHAR(64) NOT NULL,
                location VARCHAR(160) NOT NULL,
                price DECIMAL(12, 2) NOT NULL,
                capacity INT UNSIGNED NOT NULL,
                status ENUM('pending', 'approved', 'rejected', 'completed', 'cancelled') NOT NULL DEFAULT 'pending',
                is_featured BOOLEAN NOT NULL DEFAULT FALSE,
                created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                CONSTRAINT events_organizer_id_fk FOREIGN KEY (organizer_id) REFERENCES organizer_profiles(id),
                CONSTRAINT events_nonnegative_price CHECK (price >= 0),
                CONSTRAINT events_positive_capacity CHECK (capacity > 0),
                INDEX events_public_date (status, event_date, id),
                INDEX events_public_category_date (status, category, event_date, id),
                INDEX events_public_price (status, price)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
            SQL);
    }

    public function down(): void
    {
        $this->table('events')->drop()->save();
        $this->table('organizer_profiles')->drop()->save();
    }
}
