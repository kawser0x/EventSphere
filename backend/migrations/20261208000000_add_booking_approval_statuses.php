<?php

declare(strict_types=1);

use Phinx\Migration\AbstractMigration;

final class AddBookingApprovalStatuses extends AbstractMigration
{
    public function up(): void
    {
        $this->execute(<<<'SQL'
            ALTER TABLE bookings
                MODIFY status ENUM('confirmed', 'cancelled', 'completed', 'pending', 'rejected') NOT NULL DEFAULT 'pending'
            SQL);
    }

    public function down(): void
    {
        $this->execute(<<<'SQL'
            UPDATE bookings SET status = 'cancelled', cancelled_at = UTC_TIMESTAMP()
            WHERE status IN ('pending', 'rejected')
            SQL);
        $this->execute(<<<'SQL'
            ALTER TABLE bookings
                MODIFY status ENUM('confirmed', 'cancelled', 'completed') NOT NULL DEFAULT 'confirmed'
            SQL);
    }
}
