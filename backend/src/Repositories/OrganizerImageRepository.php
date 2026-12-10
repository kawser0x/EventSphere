<?php

declare(strict_types=1);

namespace EventSphere\Repositories;

use EventSphere\Database;
use PDO;

final class OrganizerImageRepository
{
    public function __construct(private readonly PDO $connection)
    {
    }

    public static function privatePath(string $key): string
    {
        return '/api/organizer-image/' . $key;
    }

    public function logoPath(string $owner): ?string
    {
        $query = $this->connection->prepare("SELECT image_key FROM organizer_images WHERE user_id = ? AND kind = 'logo'");
        $query->execute([$owner]);
        $key = $query->fetchColumn();

        return $key === false ? null : self::privatePath($key);
    }

    public function replace(string $owner, string $role, string $kind, array $image): ?string
    {
        return Database::transaction($this->connection, function () use ($owner, $role, $kind, $image): ?string {
            $account = $this->connection->prepare("SELECT id FROM `user` WHERE id = ? AND COALESCE(role, 'user') = ? FOR UPDATE");
            $account->execute([$owner, $role]);
            if ($account->fetchColumn() === false) {
                return null;
            }

            $key = bin2hex(random_bytes(16));
            $upload = $this->connection->prepare(<<<'SQL'
                INSERT INTO organizer_images (user_id, kind, image_key, mime_type, content) VALUES (?, ?, ?, ?, ?)
                ON DUPLICATE KEY UPDATE image_key = VALUES(image_key), mime_type = VALUES(mime_type), content = VALUES(content)
                SQL);
            $upload->bindValue(1, $owner);
            $upload->bindValue(2, $kind);
            $upload->bindValue(3, $key);
            $upload->bindValue(4, $image['mime_type']);
            $upload->bindValue(5, $image['content'], PDO::PARAM_LOB);
            $upload->execute();

            $path = self::privatePath($key);
            if ($kind === 'profile') {
                $update = $this->connection->prepare('UPDATE `user` SET image = ?, updatedAt = UTC_TIMESTAMP(3) WHERE id = ?');
                $update->execute([$path, $owner]);
            }

            return $path;
        });
    }

    public function owned(string $owner, string $key): ?array
    {
        $query = $this->connection->prepare('SELECT mime_type, content FROM organizer_images WHERE user_id = ? AND image_key = ?');
        $query->execute([$owner, $key]);
        $image = $query->fetch();

        return $image === false ? null : $image;
    }

    public function publishedLogo(string $slug, string $key): ?array
    {
        $query = $this->connection->prepare(<<<'SQL'
            SELECT i.mime_type, i.content FROM organizer_images i
            JOIN organizer_profiles o ON o.user_id = i.user_id
            WHERE o.slug = ? AND o.verification_status = 'approved' AND i.kind = 'logo' AND i.image_key = ?
            SQL);
        $query->execute([$slug, $key]);
        $image = $query->fetch();

        return $image === false ? null : $image;
    }
}
