<?php

declare(strict_types=1);

use Phinx\Migration\AbstractMigration;

final class CreateEventCovers extends AbstractMigration
{
    public function up(): void
    {
        $this->execute(<<<'SQL'
            CREATE TABLE event_covers (
                event_id BIGINT UNSIGNED NOT NULL PRIMARY KEY,
                mime_type VARCHAR(20) NOT NULL,
                content MEDIUMBLOB NOT NULL,
                CONSTRAINT event_covers_event_fk FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
            SQL);
    }

    public function down(): void
    {
        $this->table('event_covers')->drop()->save();
    }
}
