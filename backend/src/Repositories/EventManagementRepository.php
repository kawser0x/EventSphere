<?php

declare(strict_types=1);

namespace EventSphere\Repositories;

use EventSphere\BookingConflict;
use EventSphere\Database;
use PDO;

final class EventManagementRepository
{
    private const FROM = ' FROM events e JOIN organizer_profiles o ON o.id = e.organizer_id';
    private const FIELDS = EventRepository::FIELDS . ", e.status, e.reviewed_at, e.rejection_reason,
        (o.verification_status = 'approved') AS organizer_verified";
    private const EDITABLE = " AND e.status IN ('pending', 'approved', 'rejected')";
    private const APPROVED_OWNER = " AND o.user_id = ? AND o.verification_status = 'approved'";

    public function __construct(private readonly PDO $connection)
    {
    }

    public function canManage(string $userId): bool
    {
        $query = $this->connection->prepare("SELECT 1 FROM organizer_profiles WHERE user_id = ? AND verification_status = 'approved'");
        $query->execute([$userId]);

        return $query->fetchColumn() !== false;
    }

    public function listOwned(string $userId, int $page): array
    {
        return $this->list(' WHERE o.user_id = ?', [$userId], $page);
    }

    public function find(array $actor, string $id): ?array
    {
        $admin = $actor['role'] === 'admin';
        $query = $this->connection->prepare('SELECT ' . self::FIELDS . self::FROM . ' WHERE e.id = ?'
            . ($admin ? '' : ' AND o.user_id = ?'));
        $query->execute($admin ? [$id] : [$id, $actor['id']]);
        $row = $query->fetch();

        return $row === false ? null : $this->format($row);
    }

    public function create(array $actor, array $fields, ?string $organizerId = null): ?array
    {
        $admin = $actor['role'] === 'admin';
        $prefix = trim(preg_replace('/[^a-z0-9]+/', '-', strtolower($fields['title'])) ?? '', '-');
        $slug = (rtrim(substr($prefix, 0, 105), '-') ?: 'event') . '-' . bin2hex(random_bytes(8));
        $query = $this->connection->prepare(<<<'SQL'
            INSERT INTO events
                (organizer_id, slug, title, description, category, type, event_date, venue, district, location, price, capacity)
            SELECT id, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
            FROM organizer_profiles WHERE verification_status = 'approved'
            SQL . ($admin ? ' AND id = ?' : ' AND user_id = ?'));
        $query->execute([$slug, ...array_values($fields), $admin ? $organizerId : $actor['id']]);

        return $query->rowCount() === 1 ? $this->find($actor, $this->connection->lastInsertId()) : null;
    }

    public function update(array $actor, string $id, int $revision, array $fields): bool
    {
        return Database::transaction($this->connection, function () use ($actor, $id, $revision, $fields): bool {
            $current = $this->lockEvent($actor, $id, $revision);
            if ($current === null) {
                return false;
            }
            $this->checkBookingTerms($id, $current, $fields);
            $resetReview = $actor['role'] === 'admin'
                ? ''
                : ", status = 'pending', reviewed_at = NULL, reviewed_by = NULL, rejection_reason = NULL";
            $query = $this->connection->prepare(<<<'SQL'
                UPDATE events SET title = ?, description = ?, category = ?, type = ?, event_date = ?,
                    venue = ?, district = ?, location = ?, price = ?, capacity = ?, revision = revision + 1
                SQL . $resetReview . ' WHERE id = ?');
            $query->execute([...array_values($fields), $id]);

            return true;
        });
    }

    public function cancel(array $actor, string $id, int $revision): bool
    {
        return Database::transaction($this->connection, function () use ($actor, $id, $revision): bool {
            if ($this->lockEvent($actor, $id, $revision) === null) {
                return false;
            }
            $cancelled = $this->connection->prepare(
                "UPDATE events SET status = 'cancelled', revision = revision + 1 WHERE id = ? AND status <> 'cancelled'",
            );
            $cancelled->execute([$id]);
            if ($cancelled->rowCount() !== 1) {
                return false;
            }
            $this->connection->prepare(
                "UPDATE bookings SET status = 'cancelled', cancelled_at = UTC_TIMESTAMP() WHERE event_id = ? AND status IN ('pending', 'confirmed')",
            )->execute([$id]);

            return true;
        });
    }

    private function lockEvent(array $actor, string $id, int $revision): ?array
    {
        $admin = $actor['role'] === 'admin';
        $query = $this->connection->prepare(
            'SELECT e.type, e.event_date, e.venue, e.district, e.location, e.price, e.capacity' . self::FROM
            . ' WHERE e.id = ? AND e.revision = ?' . ($admin ? '' : self::APPROVED_OWNER . self::EDITABLE) . ' FOR UPDATE',
        );
        $query->execute($admin ? [$id, $revision] : [$id, $revision, $actor['id']]);
        $event = $query->fetch();

        return $event === false ? null : $event;
    }

    private function checkBookingTerms(string $id, array $current, array $fields): void
    {
        [$whole, $fraction] = explode('.', $fields['price'] . '.', 3);
        $fields['price'] = (int) $whole . '.' . str_pad($fraction, 2, '0');
        $current['capacity'] = (int) $current['capacity'];
        $query = $this->connection->prepare(
            'SELECT 1 FROM bookings WHERE event_id = ? AND status IN ' . BookingRepository::OCCUPIED . ' LIMIT 1',
        );
        foreach ($current as $field => $previous) {
            if ($fields[$field] !== $previous) {
                $query->execute([$id]);
                if ($query->fetchColumn() !== false) {
                    throw new BookingConflict('booking_terms_locked', 'Type, time, venue, price, and capacity are locked while bookings exist.');
                }
                return;
            }
        }
    }

    public function reviewQueue(string $status, int $page, string $search = ''): array
    {
        $where = $status === 'all' ? ' WHERE 1 = 1' : ' WHERE e.status = ?';
        $parameters = $status === 'all' ? [] : [$status];
        if ($search !== '') {
            $where .= " AND (e.title LIKE ? ESCAPE '!' OR o.business_name LIKE ? ESCAPE '!')";
            $pattern = EventRepository::contains($search);
            array_push($parameters, $pattern, $pattern);
        }

        return $this->list($where, $parameters, $page);
    }

    public function organizers(int $page, string $search, ?string $id): array
    {
        $where = " FROM organizer_profiles WHERE verification_status = 'approved'";
        $parameters = [];
        if ($id !== null) {
            $where .= ' AND id = ?';
            $parameters[] = $id;
        } elseif ($search !== '') {
            $where .= " AND (business_name LIKE ? ESCAPE '!' OR district LIKE ? ESCAPE '!')";
            $pattern = EventRepository::contains($search);
            $parameters = [$pattern, $pattern];
        }

        $count = $this->connection->prepare('SELECT COUNT(*)' . $where);
        $count->execute($parameters);
        $total = (int) $count->fetchColumn();
        $perPage = 12;
        $totalPages = max(1, (int) ceil($total / $perPage));
        $page = min($page, $totalPages);
        $query = $this->connection->prepare('SELECT id, business_name, district' . $where
            . ' ORDER BY business_name, id LIMIT ? OFFSET ?');
        foreach ($parameters as $index => $value) {
            $query->bindValue($index + 1, $value);
        }
        $query->bindValue(count($parameters) + 1, $perPage, PDO::PARAM_INT);
        $query->bindValue(count($parameters) + 2, ($page - 1) * $perPage, PDO::PARAM_INT);
        $query->execute();

        return [
            'data' => array_map(static function (array $organizer): array {
                $organizer['id'] = (string) $organizer['id'];
                return $organizer;
            }, $query->fetchAll()),
            'meta' => ['page' => $page, 'per_page' => $perPage, 'total' => $total, 'total_pages' => $totalPages],
        ];
    }

    public function review(string $id, int $revision, string $reviewer, string $status, ?string $reason): bool
    {
        $query = $this->connection->prepare(<<<'SQL'
            UPDATE events e JOIN organizer_profiles o ON o.id = e.organizer_id
            SET e.status = ?, e.reviewed_by = ?, e.reviewed_at = UTC_TIMESTAMP(),
                e.rejection_reason = ?, e.revision = e.revision + 1
            WHERE e.id = ? AND e.revision = ? AND e.status = 'pending'
                AND o.verification_status = 'approved'
            SQL);
        $query->execute([$status, $reviewer, $reason, $id, $revision]);

        return $query->rowCount() === 1;
    }

    private function list(string $where, array $parameters, int $page): array
    {
        $count = $this->connection->prepare('SELECT COUNT(*)' . self::FROM . $where);
        $count->execute($parameters);
        $total = (int) $count->fetchColumn();
        $perPage = 8;
        $totalPages = max(1, (int) ceil($total / $perPage));
        $page = min($page, $totalPages);

        $query = $this->connection->prepare(
            'SELECT ' . self::FIELDS . self::FROM . $where . ' ORDER BY e.updated_at DESC, e.id DESC LIMIT ? OFFSET ?',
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

    private function format(array $event): array
    {
        $event['organizer_verified'] = (bool) $event['organizer_verified'];
        if ($event['reviewed_at'] !== null) {
            $event['reviewed_at'] = str_replace(' ', 'T', $event['reviewed_at']) . 'Z';
        }

        return EventRepository::eventData($event);
    }
}
