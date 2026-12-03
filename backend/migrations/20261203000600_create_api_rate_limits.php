<?php

declare(strict_types=1);

use Phinx\Migration\AbstractMigration;

final class CreateApiRateLimits extends AbstractMigration
{
    public function up(): void
    {
        $this->execute(<<<'SQL'
            CREATE TABLE api_rate_limits (
                user_id VARCHAR(36) NOT NULL,
                endpoint VARCHAR(40) NOT NULL,
                window_start BIGINT UNSIGNED NOT NULL,
                request_count SMALLINT UNSIGNED NOT NULL,
                PRIMARY KEY (user_id, endpoint)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
            SQL);
    }

    public function down(): void
    {
        $this->table('api_rate_limits')->drop()->save();
    }
}
