<?php

declare(strict_types=1);

namespace EventSphere\Repositories;

use EventSphere\Database;
use EventSphere\ReviewConflict;
use PDO;

final class ReviewRepository
{
    public const ORGANIZER_RATINGS = "SELECT e.organizer_id, ROUND(AVG(r.rating), 1) AS average, COUNT(*) AS review_count
        FROM reviews r JOIN bookings b ON b.id = r.booking_id JOIN events e ON e.id = b.event_id
        WHERE r.status = 'published' GROUP BY e.organizer_id";
    public const RATING_FIELDS = ['rating', 'rating_quality', 'rating_behavior', 'rating_value'];
    private const RATINGS = 'r.rating, r.rating_quality, r.rating_behavior, r.rating_value';
    private const FIELDS = 'r.id, ' . self::RATINGS . ', r.comment, r.status, r.revision, r.moderation_reason, r.created_at, r.updated_at';
    private const FROM = ' FROM reviews r JOIN bookings b ON b.id = r.booking_id
        JOIN events e ON e.id = b.event_id JOIN organizer_profiles o ON o.id = e.organizer_id';

    public function __construct(private readonly PDO $connection)
    {
    }

    public function booking(string $customer, string $bookingId): ?array
    {
        $query = $this->connection->prepare(
            'SELECT b.id AS booking_id, b.event_title, b.status AS booking_status, ' . self::FIELDS . '
             FROM bookings b LEFT JOIN reviews r ON r.booking_id = b.id
             WHERE b.customer_id = ? AND b.id = ?',
        );
        $query->execute([$customer, $bookingId]);
        $row = $query->fetch();
        if ($row === false) {
            return null;
        }

        $booking = [
            'booking_id' => (string) $row['booking_id'],
            'event_title' => $row['event_title'],
            'booking_status' => $row['booking_status'],
        ];

        return $booking + ['review' => $row['id'] === null ? null : $this->format(array_diff_key($row, $booking))];
    }

    public function create(string $customer, string $bookingId, array $ratings, string $comment): array
    {
        return Database::transaction($this->connection, function () use ($customer, $bookingId, $ratings, $comment): array {
            $lock = $this->connection->prepare('SELECT status FROM bookings WHERE customer_id = ? AND id = ? FOR UPDATE');
            $lock->execute([$customer, $bookingId]);
            $status = $lock->fetchColumn();
            if ($status === false) {
                throw new ReviewConflict('booking_not_found', 'Booking not found.', 404);
            }
            if ($status !== 'completed') {
                throw new ReviewConflict('booking_not_completed', 'You can review a booking once it is completed.');
            }
            if ($this->booking($customer, $bookingId)['review'] !== null) {
                throw new ReviewConflict('already_reviewed', 'This booking has already been reviewed.');
            }

            $insert = $this->connection->prepare(
                'INSERT INTO reviews (booking_id, rating, rating_quality, rating_behavior, rating_value, comment)
                    VALUES (?, ?, ?, ?, ?, ?)',
            );
            $insert->execute([$bookingId, $ratings['rating'], $ratings['rating_quality'], $ratings['rating_behavior'], $ratings['rating_value'], $comment]);

            return $this->booking($customer, $bookingId)['review'];
        });
    }

    public function edit(string $customer, string $id, int $revision, array $ratings, string $comment): array
    {
        return $this->change(
            $customer, $id, $revision,
            'r.rating = ?, r.rating_quality = ?, r.rating_behavior = ?, r.rating_value = ?, r.comment = ?',
            [$ratings['rating'], $ratings['rating_quality'], $ratings['rating_behavior'], $ratings['rating_value'], $comment],
        );
    }

    public function remove(string $customer, string $id, int $revision): void
    {
        $this->change(
            $customer, $id, $revision,
            "r.status = 'removed', r.rating = NULL, r.rating_quality = NULL, r.rating_behavior = NULL,
                r.rating_value = NULL, r.comment = '', r.moderation_reason = NULL", [],
        );
    }

    private function change(string $customer, string $id, int $revision, string $fields, array $values): array
    {
        $find = $this->connection->prepare(
            'SELECT b.id FROM reviews r JOIN bookings b ON b.id = r.booking_id WHERE r.id = ? AND b.customer_id = ?',
        );
        $find->execute([$id, $customer]);
        $bookingId = $find->fetchColumn();
        if ($bookingId === false) {
            throw new ReviewConflict('review_not_found', 'Review not found.', 404);
        }

        $update = $this->connection->prepare(
            "UPDATE reviews r JOIN bookings b ON b.id = r.booking_id SET $fields, r.revision = r.revision + 1
             WHERE r.id = ? AND b.customer_id = ? AND r.revision = ? AND b.status = 'completed' AND r.status <> 'removed'",
        );
        $update->execute([...$values, $id, $customer, $revision]);
        if ($update->rowCount() !== 1) {
            throw new ReviewConflict('review_changed', 'This review changed or was removed. Refresh to see its current state.');
        }

        return $this->booking($customer, (string) $bookingId)['review'];
    }

    public function publicForEvent(string $eventId, int $page): ?array
    {
        $query = $this->connection->prepare(
            'SELECT o.id' . EventRepository::PUBLIC_CATALOG . ' AND e.id = ?',
        );
        $query->execute([$eventId]);
        $organizer = $query->fetchColumn();
        if ($organizer === false) {
            return null;
        }

        return $this->publishedReviews('b.event_id', $eventId, (string) $organizer, $page);
    }

    public function publicForOrganizer(string $organizerId, int $page): array
    {
        return $this->publishedReviews('o.id', $organizerId, $organizerId, $page, true);
    }

    private function publishedReviews(string $scope, string $id, string $organizer, int $page, bool $includeEvent = false): array
    {
        $fields = 'r.id, ' . self::RATINGS . ', r.comment, r.created_at, b.customer_name';
        $result = $this->paginate(
            $fields . ($includeEvent ? ', b.event_title' : ''),
            " WHERE $scope = ? AND r.status = 'published'", [$id], $page, 6, $this->formatPublic(...),
        );
        $rating = $this->connection->prepare(
            "SELECT ROUND(AVG(r.rating), 1) AS average, COUNT(*) AS count" . self::FROM
            . " WHERE e.organizer_id = ? AND r.status = 'published'",
        );
        $rating->execute([$organizer]);
        $summary = $rating->fetch();
        $result['meta']['organizer_rating'] = [
            'average' => $summary['average'] === null ? null : (float) $summary['average'],
            'count' => (int) $summary['count'],
        ];

        return $result;
    }

    private function formatPublic(array $row): array
    {
        $words = preg_split('/\s+/u', trim($row['customer_name']), -1, PREG_SPLIT_NO_EMPTY) ?: [];
        $displayName = $words[0] ?? 'Customer';
        if (count($words) > 1) {
            $displayName .= ' ' . mb_substr($words[array_key_last($words)], 0, 1) . '.';
        }
        unset($row['customer_name']);

        return $this->format($row) + ['reviewer_name' => $displayName];
    }

    public function moderationQueue(string $status, int $page): array
    {
        return $this->paginate(
            self::FIELDS . ', b.event_title, b.customer_name, o.business_name AS organizer_name',
            ' WHERE r.status = ?', [$status], $page, 12, $this->format(...),
        );
    }

    public function forCustomer(string $customer, int $page): array
    {
        return $this->paginate(
            self::FIELDS . ', b.id AS booking_id, b.event_title, o.business_name AS organizer_name',
            " WHERE b.customer_id = ? AND r.status <> 'removed'", [$customer], $page, 12,
            fn (array $row): array => ['booking_id' => (string) $row['booking_id']] + $this->format($row),
        );
    }

    public function moderate(string $id, int $revision, string $admin, string $status, ?string $reason): void
    {
        $current = $status === 'hidden' ? 'published' : 'hidden';
        $update = $this->connection->prepare(
            'UPDATE reviews SET status = ?, moderation_reason = ?, moderator_id = ?, moderated_at = UTC_TIMESTAMP(),
                revision = revision + 1 WHERE id = ? AND revision = ? AND status = ?',
        );
        $update->execute([$status, $reason, $admin, $id, $revision, $current]);
        if ($update->rowCount() !== 1) {
            throw new ReviewConflict('review_changed', 'This review changed or was removed. Refresh to see its current state.');
        }
    }

    private function paginate(string $fields, string $where, array $parameters, int $page, int $perPage, callable $format): array
    {
        $query = $this->connection->prepare('SELECT COUNT(*)' . self::FROM . $where);
        $query->execute($parameters);
        $total = (int) $query->fetchColumn();
        $totalPages = max(1, (int) ceil($total / $perPage));
        $page = min($page, $totalPages);
        $list = $this->connection->prepare(
            "SELECT $fields" . self::FROM . $where . ' ORDER BY r.id DESC LIMIT ? OFFSET ?',
        );
        foreach ($parameters as $index => $parameter) {
            $list->bindValue($index + 1, $parameter);
        }
        $list->bindValue(count($parameters) + 1, $perPage, PDO::PARAM_INT);
        $list->bindValue(count($parameters) + 2, ($page - 1) * $perPage, PDO::PARAM_INT);
        $list->execute();

        return [
            'data' => array_map($format, $list->fetchAll()),
            'meta' => ['page' => $page, 'per_page' => $perPage, 'total' => $total, 'total_pages' => $totalPages],
        ];
    }

    private function format(array $row): array
    {
        $row['id'] = (string) $row['id'];
        foreach (self::RATING_FIELDS as $field) {
            $row[$field] = $row[$field] === null ? null : (int) $row[$field];
        }
        if (isset($row['revision'])) {
            $row['revision'] = (int) $row['revision'];
        }
        foreach (['created_at', 'updated_at'] as $field) {
            if (isset($row[$field])) {
                $row[$field] = str_replace(' ', 'T', $row[$field]) . 'Z';
            }
        }

        return $row;
    }
}
