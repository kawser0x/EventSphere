<?php

declare(strict_types=1);

use Phinx\Migration\AbstractMigration;

final class AddAdminBookingCancellation extends AbstractMigration
{
    public function change(): void
    {
        $this->table('bookings')
            ->addColumn('admin_cancelled_by', 'string', ['limit' => 36, 'null' => true])
            ->addColumn('cancellation_reason', 'string', ['limit' => 500, 'null' => true])
            ->update();
    }
}
