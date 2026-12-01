<?php

declare(strict_types=1);

use Phinx\Migration\AbstractMigration;

final class ExtendOrganizerProfiles extends AbstractMigration
{
    public function up(): void
    {
        $this->execute(<<<'SQL'
            ALTER TABLE organizer_profiles
                ADD phone VARCHAR(24) NULL,
                ADD district VARCHAR(64) NULL,
                ADD address VARCHAR(250) NULL,
                ADD category_specialization ENUM('birthday', 'wedding', 'concert', 'corporate', 'cultural', 'others') NULL,
                ADD submitted_at DATETIME(3) NULL,
                ADD reviewed_at DATETIME(3) NULL,
                ADD reviewed_by VARCHAR(36) NULL,
                ADD rejection_reason VARCHAR(500) NULL,
                ADD INDEX organizer_review_queue (verification_status, submitted_at, id)
            SQL);
    }

    public function down(): void
    {
        $this->execute(<<<'SQL'
            ALTER TABLE organizer_profiles
                DROP INDEX organizer_review_queue,
                DROP phone,
                DROP district,
                DROP address,
                DROP category_specialization,
                DROP submitted_at,
                DROP reviewed_at,
                DROP reviewed_by,
                DROP rejection_reason
            SQL);
    }
}
