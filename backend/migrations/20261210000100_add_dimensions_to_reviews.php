<?php

declare(strict_types=1);

use Phinx\Migration\AbstractMigration;

final class AddDimensionsToReviews extends AbstractMigration
{
    public function up(): void
    {
        $this->execute(<<<'SQL'
            ALTER TABLE reviews
                ADD rating_quality TINYINT UNSIGNED NULL CHECK (rating_quality BETWEEN 1 AND 5),
                ADD rating_behavior TINYINT UNSIGNED NULL CHECK (rating_behavior BETWEEN 1 AND 5),
                ADD rating_value TINYINT UNSIGNED NULL CHECK (rating_value BETWEEN 1 AND 5)
            SQL);
    }

    public function down(): void
    {
        $this->execute('ALTER TABLE reviews DROP rating_quality, DROP rating_behavior, DROP rating_value');
    }
}
