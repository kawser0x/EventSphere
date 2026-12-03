<?php

declare(strict_types=1);

namespace EventSphere\Repositories;

use PDO;

final class SavedEventRepository
{
    public function __construct(private readonly PDO $connection)
    {
    }

    public function contains(string $customer, string $eventId): bool
    {
        $query = $this->connection->prepare('SELECT 1 FROM saved_events WHERE customer_id = ? AND event_id = ?');
        $query->execute([$customer, $eventId]);

        return $query->fetchColumn() !== false;
    }

    public function save(string $customer, string $eventId): bool
    {
        $query = $this->connection->prepare(
            'INSERT INTO saved_events (customer_id, event_id, event_title) SELECT ?, e.id, e.title'
            . EventRepository::PUBLIC_CATALOG . ' AND e.id = ?
             ON DUPLICATE KEY UPDATE created_at = saved_events.created_at',
        );
        $query->execute([$customer, $eventId]);

        return $query->rowCount() === 1 || $this->contains($customer, $eventId);
    }

    public function remove(string $customer, string $eventId): void
    {
        $this->connection->prepare('DELETE FROM saved_events WHERE customer_id = ? AND event_id = ?')
            ->execute([$customer, $eventId]);
    }

    public function list(string $customer, int $page): array
    {
        $count = $this->connection->prepare('SELECT COUNT(*) FROM saved_events WHERE customer_id = ?');
        $count->execute([$customer]);
        $total = (int) $count->fetchColumn();
        $perPage = 12;
        $totalPages = max(1, (int) ceil($total / $perPage));
        $page = min($page, $totalPages);
        $query = $this->connection->prepare(
            'SELECT ' . EventRepository::FIELDS . ', s.event_title AS saved_title, s.created_at AS saved_at, ('
            . EventRepository::PUBLIC_VISIBILITY . ') AS is_public
             FROM saved_events s JOIN events e ON e.id = s.event_id JOIN organizer_profiles o ON o.id = e.organizer_id
             WHERE s.customer_id = ? ORDER BY s.created_at DESC, s.event_id DESC LIMIT ? OFFSET ?',
        );
        $query->bindValue(1, $customer);
        $query->bindValue(2, $perPage, PDO::PARAM_INT);
        $query->bindValue(3, ($page - 1) * $perPage, PDO::PARAM_INT);
        $query->execute();

        $items = [];
        foreach ($query as $row) {
            $items[] = $this->format($row);
        }

        return [
            'data' => $items,
            'meta' => ['page' => $page, 'per_page' => $perPage, 'total' => $total, 'total_pages' => $totalPages],
        ];
    }

    private function format(array $row): array
    {
        $item = [
            'event_id' => (string) $row['id'],
            'title' => $row['is_public'] ? $row['title'] : $row['saved_title'],
            'saved_at' => str_replace(' ', 'T', $row['saved_at']) . 'Z',
        ];
        $visible = (bool) $row['is_public'];
        unset($row['is_public'], $row['saved_title'], $row['saved_at']);

        return $item + ['event' => $visible ? EventRepository::eventData($row) : null];
    }
}
