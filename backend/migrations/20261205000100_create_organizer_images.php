<?php

declare(strict_types=1);

use Phinx\Migration\AbstractMigration;

final class CreateOrganizerImages extends AbstractMigration
{
    public function up(): void
    {
        $this->execute(<<<'SQL'
            CREATE TABLE organizer_images (
                user_id VARCHAR(36) NOT NULL,
                kind ENUM('logo', 'profile') NOT NULL,
                image_key CHAR(32) CHARACTER SET ascii COLLATE ascii_bin NOT NULL UNIQUE,
                mime_type VARCHAR(20) NOT NULL,
                content MEDIUMBLOB NOT NULL,
                PRIMARY KEY (user_id, kind)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
            SQL);
    }

    public function down(): void
    {
        if ($this->hasTable('user')) {
            $this->execute(<<<'SQL'
                UPDATE `user` u JOIN organizer_images i ON BINARY i.user_id = BINARY u.id
                SET u.image = NULL
                WHERE i.kind = 'profile' AND u.image = CONCAT('/api/organizer-image/', i.image_key)
                SQL);
        }
        $this->table('organizer_images')->drop()->save();
    }
}
