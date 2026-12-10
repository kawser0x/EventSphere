<?php

declare(strict_types=1);

namespace EventSphere\Repositories;

use DateTimeImmutable;
use DateTimeZone;
use EventSphere\BookingConflict;
use EventSphere\Database;
use EventSphere\Market;
use PDO;

final class BookingRepository
{
    public const STATUSES = ['pending', 'confirmed', 'rejected', 'completed', 'cancelled'];
    public const OCCUPIED = "('pending', 'confirmed', 'completed')";
    private const FROM = ' FROM bookings b JOIN events e ON e.id = b.event_id
        JOIN organizer_profiles o ON o.id = e.organizer_id';
    private const CAN_CANCEL = "(b.status = 'pending' OR (b.status = 'confirmed' AND b.starts_at > UTC_TIMESTAMP()))";
    private const CAN_CONFIRM = "b.status = 'pending' AND b.starts_at > UTC_TIMESTAMP() AND " . EventRepository::PUBLIC_VISIBILITY;
    private const CAN_COMPLETE = "b.status = 'confirmed' AND b.starts_at <= UTC_TIMESTAMP()
        AND e.status <> 'cancelled' AND o.verification_status = 'approved'";
    private const DETAILS = 'b.id, b.event_id, b.event_title, b.customer_name, b.event_type, b.quantity, b.unit_price,
        b.total_price, b.starts_at, b.service_date, b.status, b.created_at, b.cancelled_at, b.completed_at,
        b.cancellation_reason,
        e.slug AS event_slug, o.business_name AS organizer_name,
        (e.status = \'approved\' AND o.verification_status = \'approved\') AS is_public,
        ' . self::CAN_CANCEL . ' AS can_cancel,
        (' . self::CAN_CONFIRM . ') AS can_confirm,
        (' . self::CAN_COMPLETE . ') AS can_complete';

    public function __construct(private readonly PDO $connection)
    {
    }

    public function availability(string $eventId, ?string $date): ?array
    {
        $event = $this->event($eventId);
        if (!$event || !$event['is_public']) {
            return null;
        }
        $availability = $this->inventory($event, $date);

        return [
            'type' => $event['type'], 'capacity' => (int) $event['capacity'],
            'earliest_date' => $availability['earliest_date'],
            'available' => $availability['available'], 'remaining' => $availability['remaining'],
        ];
    }

    public function create(array $customer, string $eventId, int $quantity, ?string $date, ?string $requestId, ?int $revision): array
    {
        return Database::transaction($this->connection, function () use ($customer, $eventId, $quantity, $date, $requestId, $revision): array {
            // Every inventory change takes the event lock before it touches its bookings.
            $event = $this->event($eventId, true);
            if ($event === null) {
                throw new BookingConflict('event_not_found', 'Listing not found.', 404);
            }

            if ($requestId !== null) {
                $replay = $this->connection->prepare(
                    'SELECT b.id, b.quantity, b.service_date FROM bookings b WHERE b.customer_id = ? AND b.event_id = ? AND b.request_id = ?',
                );
                $replay->execute([$customer['id'], $eventId, $requestId]);
                $existing = $replay->fetch();
                if ($existing !== false) {
                    if ((int) $existing['quantity'] !== $quantity || $existing['service_date'] !== $date) {
                        throw new BookingConflict('booking_request_changed', 'This request was already used for a different booking.');
                    }
                    return ['booking' => $this->details((string) $existing['id']), 'created' => false];
                }
            }

            if (!$event['is_public']) {
                throw new BookingConflict('listing_unavailable', 'This listing is unavailable for booking.');
            }
            if ($revision !== null && (int) $event['revision'] !== $revision) {
                throw new BookingConflict('listing_changed', 'The listing changed. Refresh to review the latest details.');
            }
            if (($event['type'] === 'service') !== ($date !== null)) {
                throw new BookingConflict('invalid_booking_date', 'Select a date for a service package. Ticketed events use the published time.', 422);
            }

            $availability = $this->inventory($event, $date);
            if (!$availability['available'] || $quantity > $availability['remaining']) {
                $message = $event['type'] === 'ticketed'
                    ? 'There aren’t enough available seats, or ticket sales have closed.'
                    : 'This date is unavailable or the guest count exceeds the package capacity.';
                throw new BookingConflict('booking_unavailable', $message);
            }

            // Keep the price in integer paisa until writing the decimal snapshot.
            [$whole, $paisa] = explode('.', $event['price']);
            $unit = (int) $whole * 100 + (int) $paisa;
            $total = $event['type'] === 'ticketed' ? $unit * $quantity : $unit;
            $amount = sprintf('%d.%02d', intdiv($total, 100), $total % 100);
            $insert = $this->connection->prepare(<<<'SQL'
                INSERT INTO bookings (event_id, customer_id, customer_name, event_title, event_type,
                    quantity, unit_price, total_price, starts_at, service_date, request_id, status)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')
                SQL);
            $insert->execute([
                $eventId, $customer['id'], mb_substr($customer['name'], 0, 160), $event['title'], $event['type'],
                $quantity, $event['price'], $amount, $availability['starts_at'], $date, $requestId,
            ]);

            return ['booking' => $this->details($this->connection->lastInsertId()), 'created' => true];
        });
    }

    public function customerDashboard(string $customer): array
    {
        $counts = $this->connection->prepare(<<<'SQL'
            SELECT
                (SELECT COUNT(*) FROM bookings WHERE customer_id = ? AND status = 'confirmed' AND starts_at > UTC_TIMESTAMP()) AS upcoming_bookings,
                (SELECT COUNT(*) FROM bookings WHERE customer_id = ? AND status = 'pending') AS pending_bookings,
                (SELECT COUNT(*) FROM bookings WHERE customer_id = ? AND status = 'completed') AS completed_bookings,
                (SELECT COUNT(*) FROM saved_events WHERE customer_id = ?) AS saved_events,
                (SELECT COUNT(*) FROM reviews r JOIN bookings b ON b.id = r.booking_id
                    WHERE b.customer_id = ? AND r.status <> 'removed') AS reviews
            SQL);
        $counts->execute([$customer, $customer, $customer, $customer, $customer]);
        $upcoming = $this->connection->prepare(
            'SELECT ' . self::DETAILS . self::FROM
            . " WHERE b.customer_id = ? AND b.status = 'confirmed' AND b.starts_at > UTC_TIMESTAMP()"
            . ' ORDER BY b.starts_at ASC, b.id ASC LIMIT 4',
        );
        $upcoming->execute([$customer]);
        $recent = $this->connection->prepare(
            'SELECT ' . self::DETAILS . self::FROM . ' WHERE b.customer_id = ? ORDER BY b.id DESC LIMIT 5',
        );
        $recent->execute([$customer]);

        return [
            'counts' => array_map('intval', $counts->fetch()),
            'upcoming' => array_map($this->format(...), $upcoming->fetchAll()),
            'recent' => array_map($this->format(...), $recent->fetchAll()),
        ];
    }

    public function listFor(array $actor, int $page, ?string $status = null, string $search = ''): array
    {
        $conditions = match ($actor['role']) {
            'user' => ['b.customer_id = ?'],
            'organizer' => ['o.user_id = ?'],
            'admin' => [],
        };
        $parameters = $actor['role'] === 'admin' ? [] : [$actor['id']];
        if ($status !== null) {
            $conditions[] = 'b.status = ?';
            $parameters[] = $status;
        }
        if ($search !== '') {
            $pattern = EventRepository::contains($search);
            $matches = ["b.event_title LIKE ? ESCAPE '!'", "o.business_name LIKE ? ESCAPE '!'", "b.customer_name LIKE ? ESCAPE '!'"];
            array_push($parameters, $pattern, $pattern, $pattern);
            if (preg_match('/\A#?([1-9][0-9]{0,19})\z/', $search, $id)) {
                $matches[] = 'b.id = CAST(? AS DECIMAL(20, 0))';
                $parameters[] = $id[1];
            }
            $conditions[] = '(' . implode(' OR ', $matches) . ')';
        }
        $where = $conditions === [] ? '' : ' WHERE ' . implode(' AND ', $conditions);
        $count = $this->connection->prepare('SELECT COUNT(*)' . self::FROM . $where);
        $count->execute($parameters);
        $total = (int) $count->fetchColumn();
        $perPage = 12;
        $totalPages = max(1, (int) ceil($total / $perPage));
        $page = min($page, $totalPages);
        $query = $this->connection->prepare(
            'SELECT ' . self::DETAILS . self::FROM . $where . ' ORDER BY b.id DESC LIMIT ? OFFSET ?',
        );
        foreach ($parameters as $index => $value) {
            $query->bindValue($index + 1, $value);
        }
        $query->bindValue(count($parameters) + 1, $perPage, PDO::PARAM_INT);
        $query->bindValue(count($parameters) + 2, ($page - 1) * $perPage, PDO::PARAM_INT);
        $query->execute();

        return [
            'data' => array_map($this->format(...), $query->fetchAll()),
            'meta' => ['page' => $page, 'per_page' => $perPage, 'total' => $total, 'total_pages' => $totalPages],
        ];
    }

    public function organizerOverview(string $userId): array
    {
        $owned = ' WHERE o.user_id = ?';
        $upcoming = "b.status = 'confirmed' AND b.starts_at > UTC_TIMESTAMP()";
        $count = $this->connection->prepare(
            "SELECT COUNT(CASE WHEN b.status = 'pending' THEN 1 END) AS pending,
                COUNT(CASE WHEN $upcoming THEN 1 END) AS upcoming"
            . self::FROM . $owned . " AND (b.status = 'pending' OR ($upcoming))",
        );
        $count->execute([$userId]);
        $counts = array_map('intval', $count->fetch());

        $requests = $this->connection->prepare(
            'SELECT ' . self::DETAILS . self::FROM . $owned
            . " AND b.status = 'pending' ORDER BY (b.starts_at <= UTC_TIMESTAMP()), b.starts_at, b.id LIMIT 4",
        );
        $requests->execute([$userId]);

        return [
            'counts' => $counts,
            'pending_requests' => array_map($this->format(...), $requests->fetchAll()),
        ];
    }

    public function cancelByAdmin(string $id, string $admin, string $reason): array
    {
        $lookup = $this->connection->prepare('SELECT event_id FROM bookings WHERE id = ?');
        $lookup->execute([$id]);
        $eventId = $lookup->fetchColumn();
        if ($eventId === false) {
            throw new BookingConflict('booking_not_found', 'Booking not found.', 404);
        }

        return Database::transaction($this->connection, function () use ($id, $admin, $reason, $eventId): array {
            $this->event((string) $eventId, true);
            $update = $this->connection->prepare(
                "UPDATE bookings b SET status = 'cancelled', cancelled_at = UTC_TIMESTAMP(),
                    admin_cancelled_by = ?, cancellation_reason = ? WHERE b.id = ? AND " . self::CAN_CANCEL,
            );
            $update->execute([$admin, $reason, $id]);
            if ($update->rowCount() !== 1) {
                throw new BookingConflict('booking_state_conflict', 'Cancel a pending request or a confirmed booking that has yet to start.');
            }

            return $this->details($id);
        });
    }

    public function transition(string $id, array $actor, string $action): array
    {
        $ownership = $action === 'cancel' ? 'b.customer_id = ?' : 'o.user_id = ?';
        $lookup = $this->connection->prepare('SELECT b.event_id' . self::FROM . ' WHERE b.id = ? AND ' . $ownership);
        $lookup->execute([$id, $actor['id']]);
        $eventId = $lookup->fetchColumn();
        if ($eventId === false) {
            throw new BookingConflict('booking_not_found', 'Booking not found.', 404);
        }

        return Database::transaction($this->connection, function () use ($id, $actor, $action, $ownership, $eventId): array {
            $this->event((string) $eventId, true);
            [$changes, $condition, $message] = match ($action) {
                'cancel' => ["b.status = 'cancelled', b.cancelled_at = UTC_TIMESTAMP()", self::CAN_CANCEL,
                    'Cancel a pending request or a confirmed booking that has yet to start.'],
                'confirm' => ["b.status = 'confirmed'", self::CAN_CONFIRM,
                    'Only a pending request for an approved listing can be confirmed before it starts.'],
                'reject' => ["b.status = 'rejected'", "b.status = 'pending'", 'Only a pending request can be rejected.'],
                'complete' => ["b.status = 'completed', b.completed_at = UTC_TIMESTAMP()", self::CAN_COMPLETE,
                    'Only a confirmed booking can be completed once its scheduled time arrives.'],
            };
            $update = $this->connection->prepare(
                'UPDATE bookings b JOIN events e ON e.id = b.event_id JOIN organizer_profiles o ON o.id = e.organizer_id'
                    . " SET $changes WHERE b.id = ? AND $ownership AND ($condition)",
            );
            $update->execute([$id, $actor['id']]);
            if ($update->rowCount() !== 1) {
                throw new BookingConflict('booking_state_conflict', $message);
            }

            return $this->details($id);
        });
    }

    private function event(string $id, bool $lock = false): ?array
    {
        $query = $this->connection->prepare(
            "SELECT e.id, e.title, e.type, e.event_date, e.price, e.capacity, e.revision,
                (e.status = 'approved' AND o.verification_status = 'approved') AS is_public
             FROM events e JOIN organizer_profiles o ON o.id = e.organizer_id WHERE e.id = ?"
            . ($lock ? ' FOR UPDATE' : ''),
        );
        $query->execute([$id]);
        $event = $query->fetch();

        return $event === false ? null : $event;
    }

    private function inventory(array $event, ?string $date): array
    {
        $utc = new DateTimeZone('UTC');
        $starts = new DateTimeImmutable($event['event_date'], $utc);
        $capacity = (int) $event['capacity'];
        if ($event['type'] === 'ticketed') {
            $query = $this->connection->prepare(
                'SELECT COALESCE(SUM(quantity), 0) FROM bookings WHERE event_id = ? AND status IN ' . self::OCCUPIED,
            );
            $query->execute([$event['id']]);
            $remaining = max(0, $capacity - (int) $query->fetchColumn());
            $isOpen = $starts > new DateTimeImmutable('now', $utc);

            return [
                'starts_at' => $event['event_date'], 'earliest_date' => null,
                'available' => $isOpen && $remaining > 0, 'remaining' => $isOpen ? $remaining : 0,
            ];
        }

        $dhaka = new DateTimeZone(Market::TIME_ZONE);
        $earliest = max(Market::nextServiceDay()->format('Y-m-d'), $starts->setTimezone($dhaka)->format('Y-m-d'));
        if ($date === null || $date < $earliest) {
            return ['starts_at' => null, 'earliest_date' => $earliest, 'available' => null === $date ? null : false, 'remaining' => null];
        }

        $query = $this->connection->prepare(
            'SELECT 1 FROM bookings WHERE event_id = ? AND service_date = ? AND status IN ' . self::OCCUPIED . ' LIMIT 1',
        );
        $query->execute([$event['id'], $date]);
        $free = $query->fetchColumn() === false;

        return [
            'starts_at' => (new DateTimeImmutable($date, $dhaka))->setTimezone($utc)->format('Y-m-d H:i:s'),
            'earliest_date' => $earliest, 'available' => $free, 'remaining' => $free ? $capacity : 0,
        ];
    }

    private function details(string $id): array
    {
        $query = $this->connection->prepare('SELECT ' . self::DETAILS . self::FROM . ' WHERE b.id = ?');
        $query->execute([$id]);

        return $this->format($query->fetch());
    }

    private function format(array $booking): array
    {
        $booking['id'] = (string) $booking['id'];
        $booking['event_id'] = (string) $booking['event_id'];
        $booking['quantity'] = (int) $booking['quantity'];
        foreach (['is_public', 'can_cancel', 'can_confirm', 'can_complete'] as $field) {
            $booking[$field] = (bool) $booking[$field];
        }
        foreach (['starts_at', 'created_at', 'cancelled_at', 'completed_at'] as $field) {
            if ($booking[$field] !== null) {
                $booking[$field] = str_replace(' ', 'T', $booking[$field]) . 'Z';
            }
        }

        return $booking + ['currency' => Market::CURRENCY];
    }
}
