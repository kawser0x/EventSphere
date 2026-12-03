<?php

declare(strict_types=1);

namespace EventSphere\Repositories;

use EventSphere\Database;
use PDO;

final class RateLimitRepository
{
    private const LIMIT = 10;
    private const WINDOW_SECONDS = 3600;

    public function __construct(private readonly PDO $connection)
    {
    }

    public function consume(string $user, string $endpoint): ?int
    {
        return Database::transaction($this->connection, function () use ($user, $endpoint): ?int {
            $lock = $this->connection->prepare(<<<'SQL'
                INSERT INTO api_rate_limits (user_id, endpoint, window_start, request_count) VALUES (?, ?, 0, 0)
                ON DUPLICATE KEY UPDATE user_id = user_id
                SQL);
            $lock->execute([$user, $endpoint]);
            $read = $this->connection->prepare('SELECT window_start, request_count FROM api_rate_limits WHERE user_id = ? AND endpoint = ?');
            $read->execute([$user, $endpoint]);
            $row = $read->fetch();
            $now = time();
            $windowStart = intdiv($now, self::WINDOW_SECONDS) * self::WINDOW_SECONDS;
            $count = (int) $row['window_start'] === $windowStart ? (int) $row['request_count'] : 0;
            if ($count >= self::LIMIT) {
                return $windowStart + self::WINDOW_SECONDS - $now;
            }

            $update = $this->connection->prepare('UPDATE api_rate_limits SET window_start = ?, request_count = ? WHERE user_id = ? AND endpoint = ?');
            $update->execute([$windowStart, $count + 1, $user, $endpoint]);

            return null;
        });
    }
}
