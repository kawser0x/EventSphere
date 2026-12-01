<?php

declare(strict_types=1);

use Phinx\Migration\AbstractMigration;

final class CreateOrganizerDocuments extends AbstractMigration
{
    public function up(): void
    {
        $this->execute(<<<'SQL'
            CREATE TABLE organizer_documents (
                id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
                organizer_id BIGINT UNSIGNED NOT NULL,
                document_type ENUM('trade_license', 'business_proof') NOT NULL,
                storage_name VARCHAR(40) NOT NULL UNIQUE,
                original_name VARCHAR(160) NOT NULL,
                mime_type VARCHAR(32) NOT NULL,
                size_bytes INT UNSIGNED NOT NULL,
                UNIQUE (organizer_id, document_type),
                CONSTRAINT organizer_documents_profile_fk FOREIGN KEY (organizer_id) REFERENCES organizer_profiles(id)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
            SQL);
    }

    public function down(): void
    {
        $this->table('organizer_documents')->drop()->save();
    }
}
