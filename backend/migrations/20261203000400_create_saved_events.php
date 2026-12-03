<?php

declare(strict_types=1);

use Phinx\Migration\AbstractMigration;

final class CreateSavedEvents extends AbstractMigration
{
    public function up(): void
    {
        $this->execute(<<<'SQL'
            CREATE TABLE saved_events (
                customer_id VARCHAR(36) NOT NULL,
                event_id BIGINT UNSIGNED NOT NULL,
                event_title VARCHAR(160) NOT NULL,
                created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                PRIMARY KEY (customer_id, event_id),
                CONSTRAINT saved_events_event_fk FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
                INDEX saved_events_customer_date (customer_id, created_at, event_id)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
            SQL);
    }

    public function down(): void
    {
        $this->table('saved_events')->drop()->save();
    }
}
