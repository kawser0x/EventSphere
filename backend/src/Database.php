<?php

declare(strict_types=1);

namespace EventSphere;

use PDO;
use RuntimeException;
use Throwable;

final class Database
{
    public static function transaction(PDO $connection, callable $operation): mixed
    {
        $connection->beginTransaction();
        try {
            $result = $operation();
            $connection->commit();

            return $result;
        } catch (Throwable $error) {
            if ($connection->inTransaction()) {
                $connection->rollBack();
            }
            throw $error;
        }
    }

    public static function connect(array $settings): PDO
    {
        $port = filter_var($settings['port'], FILTER_VALIDATE_INT, ['options' => [
            'min_range' => 1,
            'max_range' => 65535,
        ]]);

        if ($port === false) {
            throw new RuntimeException('DB_PORT must be between 1 and 65535.');
        }

        $dsn = sprintf('mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4', $settings['host'], $port, $settings['name']);
        $options = [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ];
        $sslCaFile = $settings['ssl_ca_file'] ?? '';
        if ($sslCaFile !== '') {
            if (!is_file($sslCaFile) || !is_readable($sslCaFile)) {
                throw new RuntimeException('DB_SSL_CA_FILE must point to a readable certificate bundle.');
            }
            $options[PDO::MYSQL_ATTR_SSL_CA] = $sslCaFile;
            $options[PDO::MYSQL_ATTR_SSL_VERIFY_SERVER_CERT] = true;
        }

        $connection = new PDO($dsn, $settings['user'], $settings['pass'], $options);
        $connection->exec("SET time_zone = '+00:00'");

        return $connection;
    }
}
