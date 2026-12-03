<?php

declare(strict_types=1);

use Phinx\Migration\AbstractMigration;

final class AddEventReviewFields extends AbstractMigration
{
    public function change(): void
    {
        $this->table('events')
            ->addColumn('revision', 'integer', ['signed' => false, 'default' => 1])
            ->addColumn('reviewed_by', 'string', ['limit' => 36, 'null' => true])
            ->addColumn('reviewed_at', 'datetime', ['null' => true])
            ->addColumn('rejection_reason', 'string', ['limit' => 500, 'null' => true])
            ->addIndex(['status', 'updated_at', 'id'], ['name' => 'events_review_queue'])
            ->update();
    }
}
