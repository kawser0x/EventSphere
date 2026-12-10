<?php

declare(strict_types=1);

namespace EventSphere\Repositories;

use PDO;
use Throwable;

final class OrganizerRepository
{
    private const FIELDS = 'id, business_name, phone, district, address, category_specialization, bio,
        verification_status, submitted_at, reviewed_at, rejection_reason';

    public function __construct(private readonly PDO $connection)
    {
    }

    public function application(string $userId): ?array
    {
        $query = $this->connection->prepare('SELECT ' . self::FIELDS . ' FROM organizer_profiles WHERE user_id = ?');
        $query->execute([$userId]);
        $profile = $query->fetch();

        if ($profile === false) {
            return null;
        }

        $documents = $this->documentsFor([$profile['id']]);

        return $this->formatProfile($profile) + ['documents' => $documents[$profile['id']] ?? []];
    }

    /** @return list<string>|null Old storage names, or null if the profile cannot be edited. */
    public function submit(string $userId, array $fields, array $documents): ?array
    {
        $this->connection->beginTransaction();
        try {
            // Lock the account even when it does not have a profile yet.
            $lock = $this->connection->prepare('SELECT id FROM `user` WHERE id = ? FOR UPDATE');
            $lock->execute([$userId]);
            if ($lock->fetchColumn() === false) {
                $this->connection->rollBack();
                return null;
            }

            $lookup = $this->connection->prepare(
                'SELECT id, verification_status FROM organizer_profiles WHERE user_id = ? FOR UPDATE',
            );
            $lookup->execute([$userId]);
            $current = $lookup->fetch();
            if ($current !== false && $current['verification_status'] !== 'rejected') {
                $this->connection->rollBack();
                return null;
            }

            $oldNames = [];
            if ($current === false) {
                $insert = $this->connection->prepare(<<<'SQL'
                    INSERT INTO organizer_profiles
                        (business_name, phone, district, address, category_specialization, user_id, slug, submitted_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, UTC_TIMESTAMP(3))
                    SQL);
                $insert->execute([
                    $fields['business_name'], $fields['phone'], $fields['district'], $fields['address'],
                    $fields['category_specialization'], $userId, 'organizer-' . bin2hex(random_bytes(16)),
                ]);
                $id = $this->connection->lastInsertId();
            } else {
                $id = $current['id'];
                $update = $this->connection->prepare(<<<'SQL'
                    UPDATE organizer_profiles
                    SET business_name = ?, phone = ?, district = ?, address = ?, category_specialization = ?,
                        verification_status = 'pending', submitted_at = UTC_TIMESTAMP(3),
                        reviewed_at = NULL, reviewed_by = NULL, rejection_reason = NULL
                    WHERE id = ?
                    SQL);
                $update->execute([
                    $fields['business_name'], $fields['phone'], $fields['district'], $fields['address'],
                    $fields['category_specialization'], $id,
                ]);
                $old = $this->connection->prepare('SELECT storage_name FROM organizer_documents WHERE organizer_id = ?');
                $old->execute([$id]);
                $oldNames = $old->fetchAll(PDO::FETCH_COLUMN);
                $this->connection->prepare('DELETE FROM organizer_documents WHERE organizer_id = ?')->execute([$id]);
            }

            $insertDocument = $this->connection->prepare(<<<'SQL'
                INSERT INTO organizer_documents
                    (organizer_id, document_type, storage_name, original_name, mime_type, size_bytes)
                VALUES (?, ?, ?, ?, ?, ?)
                SQL);
            foreach ($documents as $type => $document) {
                $insertDocument->execute([
                    $id, $type, $document['storage_name'], $document['original_name'],
                    $document['mime_type'], $document['size_bytes'],
                ]);
            }
            $this->connection->commit();

            return $oldNames;
        } catch (Throwable $error) {
            if ($this->connection->inTransaction()) {
                $this->connection->rollBack();
            }
            throw $error;
        }
    }

    public function updateProfile(string $userId, array $fields): ?array
    {
        $assignments = [];
        $values = [];
        foreach (['phone', 'category_specialization', 'bio'] as $column) {
            if (array_key_exists($column, $fields)) {
                $assignments[] = "$column = ?";
                $values[] = $fields[$column];
            }
        }

        $update = $this->connection->prepare(
            'UPDATE organizer_profiles SET ' . implode(', ', $assignments)
                . " WHERE user_id = ? AND verification_status = 'approved'",
        );
        $update->execute([...$values, $userId]);
        $profile = $this->application($userId);

        return ($profile['verification_status'] ?? null) === 'approved' ? $profile : null;
    }

    public function accessibleDocument(string $id, array $user): ?array
    {
        if (!in_array($user['role'], ['organizer', 'admin'], true)) {
            return null;
        }

        $query = $this->connection->prepare(<<<'SQL'
            SELECT documents.storage_name, documents.original_name, documents.mime_type, documents.size_bytes
            FROM organizer_documents AS documents
            JOIN organizer_profiles AS profiles ON profiles.id = documents.organizer_id
            WHERE documents.id = ? AND (? = 'admin' OR profiles.user_id = ?)
            SQL);
        $query->execute([$id, $user['role'], $user['id']]);
        $document = $query->fetch();

        return $document === false ? null : $document;
    }

    public function reviewQueue(string $status, int $page): array
    {
        $pageSize = 8;
        $where = ' WHERE user_id IS NOT NULL AND submitted_at IS NOT NULL AND verification_status = ?';
        $count = $this->connection->prepare('SELECT COUNT(*) FROM organizer_profiles' . $where);
        $count->execute([$status]);
        $total = (int) $count->fetchColumn();
        $totalPages = max(1, (int) ceil($total / $pageSize));
        $page = min($page, $totalPages);

        $query = $this->connection->prepare(
            'SELECT ' . self::FIELDS . ' FROM organizer_profiles' . $where
                . ' ORDER BY submitted_at DESC, id DESC LIMIT ? OFFSET ?',
        );
        $query->bindValue(1, $status);
        $query->bindValue(2, $pageSize, PDO::PARAM_INT);
        $query->bindValue(3, ($page - 1) * $pageSize, PDO::PARAM_INT);
        $query->execute();
        $profiles = $query->fetchAll();
        $documents = $this->documentsFor(array_column($profiles, 'id'));

        return [
            'data' => array_map(
                fn (array $profile): array => $this->formatProfile($profile) + ['documents' => $documents[$profile['id']] ?? []],
                $profiles,
            ),
            'meta' => ['page' => $page, 'per_page' => $pageSize, 'total' => $total, 'total_pages' => $totalPages],
        ];
    }

    public function review(string $id, string $documentId, string $reviewer, string $status, ?string $reason): bool
    {
        // Include a document from this submission so a stale review cannot decide a resubmission.
        $update = $this->connection->prepare(<<<'SQL'
            UPDATE organizer_profiles
            SET verification_status = ?, reviewed_by = ?, reviewed_at = UTC_TIMESTAMP(3), rejection_reason = ?
            WHERE id = ? AND user_id IS NOT NULL AND submitted_at IS NOT NULL AND verification_status = 'pending'
                AND EXISTS (SELECT 1 FROM organizer_documents WHERE id = ? AND organizer_id = organizer_profiles.id)
            SQL);
        $update->execute([$status, $reviewer, $reason, $id, $documentId]);

        return $update->rowCount() === 1;
    }

    private function documentsFor(array $ids): array
    {
        if ($ids === []) {
            return [];
        }

        $parameters = implode(', ', array_fill(0, count($ids), '?'));
        $query = $this->connection->prepare(
            'SELECT organizer_id, id, document_type, original_name, size_bytes
             FROM organizer_documents WHERE organizer_id IN (' . $parameters . ') ORDER BY id',
        );
        $query->execute($ids);
        $documents = [];
        foreach ($query as $document) {
            $owner = $document['organizer_id'];
            unset($document['organizer_id']);
            $document['id'] = (string) $document['id'];
            $document['size_bytes'] = (int) $document['size_bytes'];
            $documents[$owner][] = $document;
        }

        return $documents;
    }

    private function formatProfile(array $profile): array
    {
        $profile['id'] = (string) $profile['id'];
        foreach (['submitted_at', 'reviewed_at'] as $field) {
            if ($profile[$field] !== null) {
                $profile[$field] = str_replace(' ', 'T', $profile[$field]) . 'Z';
            }
        }

        return self::formatCategories($profile);
    }

    public static function formatCategories(array $profile): array
    {
        $stored = $profile['category_specialization'];
        $categories = $stored === null || $stored === '' ? [] : explode(',', $stored);
        $profile['category_specialization'] = $categories[0] ?? null;
        $profile['category_specializations'] = $categories;

        return $profile;
    }
}
