<?php

declare(strict_types=1);

use Phinx\Migration\AbstractMigration;

final class CreateBookings extends AbstractMigration
{
    public function up(): void
    {
        $this->execute(<<<'SQL'
            CREATE TABLE bookings (
                id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
                event_id BIGINT UNSIGNED NOT NULL,
                customer_id VARCHAR(36) NOT NULL,
                customer_name VARCHAR(160) NOT NULL,
                event_title VARCHAR(160) NOT NULL,
                event_type ENUM('ticketed', 'service') NOT NULL,
                quantity INT UNSIGNED NOT NULL,
                unit_price DECIMAL(12, 2) NOT NULL,
                total_price DECIMAL(18, 2) NOT NULL,
                starts_at DATETIME NOT NULL,
                service_date DATE NULL,
                request_id CHAR(36) NULL,
                status ENUM('confirmed', 'cancelled', 'completed') NOT NULL DEFAULT 'confirmed',
                created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                cancelled_at DATETIME NULL,
                completed_at DATETIME NULL,
                CONSTRAINT bookings_event_fk FOREIGN KEY (event_id) REFERENCES events(id),
                CONSTRAINT bookings_valid_quantity CHECK (quantity > 0),
                CONSTRAINT bookings_nonnegative_prices CHECK (unit_price >= 0 AND total_price >= 0),
                CONSTRAINT bookings_valid_date CHECK (
                    (event_type = 'service' AND service_date IS NOT NULL)
                    OR (event_type = 'ticketed' AND service_date IS NULL)
                ),
                UNIQUE KEY bookings_request (customer_id, event_id, request_id),
                INDEX bookings_customer (customer_id, id),
                INDEX bookings_availability (event_id, status, service_date)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
            SQL);
    }

    public function down(): void
    {
        $this->table('bookings')->drop()->save();
    }
}
