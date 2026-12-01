<?php

declare(strict_types=1);

namespace EventSphere\Repositories;

use PDO;

final class OrganizerRepository
{
    private const FIELDS = 'id, business_name, phone, district, address, category_specialization,
        verification_status, submitted_at, reviewed_at, rejection_reason';

    public function __construct(private readonly PDO $connection)
    {
    }

    public function application(string $userId): ?array
    {
        $query = $this->connection->prepare('SELECT ' . self::FIELDS . ' FROM organizer_profiles WHERE user_id = ?');
        $query->execute([$userId]);
        $profile = $query->fetch();

        return $profile === false ? null : $this->formatProfile($profile);
    }

    private function formatProfile(array $profile): array
    {
        $profile['id'] = (string) $profile['id'];
        foreach (['submitted_at', 'reviewed_at'] as $field) {
            if ($profile[$field] !== null) {
                $profile[$field] = str_replace(' ', 'T', $profile[$field]) . 'Z';
            }
        }

        return $profile;
    }
}
