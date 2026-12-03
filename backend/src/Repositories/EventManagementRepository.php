<?php

declare(strict_types=1);

namespace EventSphere\Repositories;

use PDO;

final class EventManagementRepository
{
    private const FROM = ' FROM events e JOIN organizer_profiles o ON o.id = e.organizer_id';
    private const FIELDS = EventRepository::FIELDS . ', e.status, e.revision, e.reviewed_at, e.rejection_reason';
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

    public function owned(string $userId, string $id): ?array
    {
        $query = $this->connection->prepare('SELECT ' . self::FIELDS . self::FROM . ' WHERE o.user_id = ? AND e.id = ?');
        $query->execute([$userId, $id]);
        $row = $query->fetch();

        return $row === false ? null : $this->format($row);
    }

    public function create(string $userId, array $fields): ?array
    {
        $prefix = trim(preg_replace('/[^a-z0-9]+/', '-', strtolower($fields['title'])) ?? '', '-');
        $slug = (rtrim(substr($prefix, 0, 105), '-') ?: 'event') . '-' . bin2hex(random_bytes(8));
        $query = $this->connection->prepare(<<<'SQL'
            INSERT INTO events
                (organizer_id, slug, title, description, category, type, event_date, venue, district, location, price, capacity)
            SELECT id, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
            FROM organizer_profiles WHERE user_id = ? AND verification_status = 'approved'
            SQL);
        $query->execute([$slug, ...array_values($fields), $userId]);

        return $query->rowCount() === 1 ? $this->owned($userId, $this->connection->lastInsertId()) : null;
    }

    public function update(string $userId, string $id, int $revision, array $fields): bool
    {
        $query = $this->connection->prepare(
            'UPDATE events e JOIN organizer_profiles o ON o.id = e.organizer_id
                SET e.title = ?, e.description = ?, e.category = ?, e.type = ?, e.event_date = ?,
                    e.venue = ?, e.district = ?, e.location = ?, e.price = ?, e.capacity = ?,
                    e.status = \'pending\', e.reviewed_at = NULL, e.reviewed_by = NULL, e.rejection_reason = NULL,
                    e.revision = e.revision + 1
                WHERE e.id = ? AND e.revision = ?' . self::APPROVED_OWNER . self::EDITABLE,
        );
        $query->execute([...array_values($fields), $id, $revision, $userId]);

        return $query->rowCount() === 1;
    }

    public function cancel(string $userId, string $id, int $revision): bool
    {
        $query = $this->connection->prepare(
            "UPDATE events e JOIN organizer_profiles o ON o.id = e.organizer_id
                SET e.status = 'cancelled', e.revision = e.revision + 1
                WHERE e.id = ? AND e.revision = ?" . self::APPROVED_OWNER . self::EDITABLE,
        );
        $query->execute([$id, $revision, $userId]);

        return $query->rowCount() === 1;
    }

    public function reviewQueue(string $status, int $page): array
    {
        return $this->list(' WHERE o.user_id IS NOT NULL AND e.status = ?', [$status], $page);
    }

    public function review(string $id, int $revision, string $reviewer, string $status, ?string $reason): bool
    {
        $query = $this->connection->prepare(<<<'SQL'
            UPDATE events e JOIN organizer_profiles o ON o.id = e.organizer_id
            SET e.status = ?, e.reviewed_by = ?, e.reviewed_at = UTC_TIMESTAMP(),
                e.rejection_reason = ?, e.revision = e.revision + 1
            WHERE e.id = ? AND e.revision = ? AND e.status = 'pending'
                AND o.user_id IS NOT NULL AND o.verification_status = 'approved'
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
        $event['revision'] = (int) $event['revision'];
        if ($event['reviewed_at'] !== null) {
            $event['reviewed_at'] = str_replace(' ', 'T', $event['reviewed_at']) . 'Z';
        }

        return EventRepository::eventData($event);
    }
}
