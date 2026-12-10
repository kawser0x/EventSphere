<?php

declare(strict_types=1);

use Phinx\Migration\AbstractMigration;

final class AllowMultipleOrganizerCategories extends AbstractMigration
{
    public function up(): void
    {
        $this->execute(<<<'SQL'
            ALTER TABLE organizer_profiles
                MODIFY category_specialization SET('birthday', 'wedding', 'concert', 'corporate', 'cultural', 'others') NULL
            SQL);
    }

    public function down(): void
    {
        $this->execute(<<<'SQL'
            UPDATE organizer_profiles
            SET category_specialization = NULLIF(SUBSTRING_INDEX(CAST(category_specialization AS CHAR), ',', 1), '')
            SQL);
        $this->execute(<<<'SQL'
            ALTER TABLE organizer_profiles
                MODIFY category_specialization ENUM('birthday', 'wedding', 'concert', 'corporate', 'cultural', 'others') NULL
            SQL);
    }
}
