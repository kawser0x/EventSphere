<?php

declare(strict_types=1);

namespace EventSphere\Repositories;

use PDO;
use Throwable;

final class EventCoverRepository
{
    private const COVER = 'SELECT c.mime_type, c.content
        FROM event_covers c JOIN events e ON e.id = c.event_id
        JOIN organizer_profiles o ON o.id = e.organizer_id';

    public function __construct(private readonly PDO $connection)
    {
    }

    public function replace(string $id, string $owner, int $revision, string $mime, string $bytes): bool
    {
        $this->connection->beginTransaction();
        try {
            $event = $this->connection->prepare(<<<'SQL'
                UPDATE events e JOIN organizer_profiles o ON o.id = e.organizer_id
                SET e.status = 'pending', e.revision = e.revision + 1,
                    e.reviewed_at = NULL, e.reviewed_by = NULL, e.rejection_reason = NULL
                WHERE e.id = ? AND o.user_id = ? AND e.revision = ?
                    AND e.status IN ('pending', 'approved', 'rejected') AND o.verification_status = 'approved'
                SQL);
            $event->execute([$id, $owner, $revision]);
            if ($event->rowCount() !== 1) {
                $this->connection->rollBack();
                return false;
            }

            $cover = $this->connection->prepare(<<<'SQL'
                INSERT INTO event_covers (event_id, mime_type, content) VALUES (?, ?, ?)
                ON DUPLICATE KEY UPDATE mime_type = VALUES(mime_type), content = VALUES(content)
                SQL);
            $cover->bindValue(1, $id);
            $cover->bindValue(2, $mime);
            $cover->bindValue(3, $bytes, PDO::PARAM_LOB);
            $cover->execute();
            $this->connection->commit();

            return true;
        } catch (Throwable $error) {
            if ($this->connection->inTransaction()) {
                $this->connection->rollBack();
            }
            throw $error;
        }
    }

    public function published(string $slug, string $revision): ?array
    {
        $query = $this->connection->prepare(
            self::COVER . " WHERE e.slug = ? AND e.revision = ? AND e.status = 'approved' AND o.verification_status = 'approved'",
        );
        $query->execute([$slug, $revision]);
        $cover = $query->fetch();

        return $cover === false ? null : $cover;
    }

    public function preview(string $id, array $user): ?array
    {
        $query = $this->connection->prepare(self::COVER . " WHERE e.id = ? AND (? = 'admin' OR o.user_id = ?)");
        $query->execute([$id, $user['role'], $user['id']]);
        $cover = $query->fetch();

        return $cover === false ? null : $cover;
    }
}
