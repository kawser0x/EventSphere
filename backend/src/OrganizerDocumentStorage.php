<?php

declare(strict_types=1);

namespace EventSphere;

use finfo;
use Psr\Http\Message\UploadedFileInterface;
use RuntimeException;

final class OrganizerDocumentStorage
{
    public const TYPES = ['trade_license', 'business_proof'];
    public const MAX_BYTES = 5 * 1024 * 1024;
    public const LINK_SECONDS = 120;

    private const EXTENSIONS = ['application/pdf' => 'pdf', 'image/jpeg' => 'jpg', 'image/png' => 'png'];

    public function __construct(
        private readonly string $path,
        private readonly string $secret,
    ) {
    }

    public function configured(): bool
    {
        return strlen($this->secret) >= 32;
    }

    public function inspect(UploadedFileInterface $upload): ?array
    {
        $size = $upload->getSize();
        if ($upload->getError() !== UPLOAD_ERR_OK || $size === null || $size < 1 || $size > self::MAX_BYTES) {
            return null;
        }

        $stream = $upload->getStream();
        $mime = (new finfo(FILEINFO_MIME_TYPE))->buffer($stream->read(8192));
        $stream->rewind();

        if (!is_string($mime) || !isset(self::EXTENSIONS[$mime])) {
            return null;
        }

        $name = basename(str_replace('\\', '/', $upload->getClientFilename() ?? ''));
        $name = preg_replace('/[^A-Za-z0-9._-]+/', '_', $name) ?? '';
        $name = trim(substr(pathinfo($name, PATHINFO_FILENAME), 0, 150), '._-') ?: 'document';
        $extension = self::EXTENSIONS[$mime];

        return [
            'storage_name' => bin2hex(random_bytes(16)) . '.' . $extension,
            'original_name' => $name . '.' . $extension,
            'mime_type' => $mime,
            'size_bytes' => $size,
        ];
    }

    public function store(UploadedFileInterface $upload, string $name): void
    {
        $target = $this->filePath($name, true);
        $source = $upload->getStream()->detach();
        if (!is_resource($source)) {
            throw new RuntimeException('Uploaded document stream is unavailable.');
        }

        $output = null;
        $complete = false;
        try {
            $output = fopen($target, 'xb');
            if ($output === false || (PHP_OS_FAMILY !== 'Windows' && !chmod($target, 0600))) {
                throw new RuntimeException('Private document file could not be opened.');
            }
            if (stream_copy_to_stream($source, $output, self::MAX_BYTES + 1) !== $upload->getSize()) {
                throw new RuntimeException('Private document was not written in full.');
            }
            $complete = fflush($output);
            if (!$complete) {
                throw new RuntimeException('Private document could not be saved.');
            }
        } finally {
            fclose($source);
            if (is_resource($output)) {
                fclose($output);
                if (!$complete && !unlink($target)) {
                    error_log('An incomplete organizer document could not be removed.');
                }
            }
        }
    }

    public function remove(string $name): void
    {
        $target = $this->filePath($name);
        if (is_file($target) && !unlink($target)) {
            error_log('An organizer document could not be removed from private storage.');
        }
    }

    /** @return resource|null */
    public function open(string $name)
    {
        $target = $this->filePath($name);

        return is_file($target) ? fopen($target, 'rb') ?: null : null;
    }

    public function sign(string $id, string $userId): string
    {
        $payload = $id . '.' . (time() + self::LINK_SECONDS);

        return $payload . '.' . $this->signature($payload, $userId);
    }

    public function verify(string $token, string $userId): ?string
    {
        if (!preg_match('/\A([1-9][0-9]{0,19})\.([0-9]{10,11})\.([a-f0-9]{64})\z/', $token, $parts)) {
            return null;
        }

        [, $id, $expires, $signature] = $parts;
        if ((int) $expires <= time() || !hash_equals($this->signature("$id.$expires", $userId), $signature)) {
            return null;
        }

        return $id;
    }

    private function signature(string $payload, string $userId): string
    {
        return hash_hmac('sha256', $payload . ':' . $userId, $this->secret);
    }

    private function filePath(string $name, bool $create = false): string
    {
        if (!preg_match('/\A[a-f0-9]{32}\.(?:pdf|jpg|png)\z/', $name)) {
            throw new RuntimeException('Invalid private storage filename.');
        }

        if ($create && !is_dir($this->path) && !@mkdir($this->path, 0700, true) && !is_dir($this->path)) {
            throw new RuntimeException('Private document directory could not be created.');
        }

        $directory = realpath($this->path);
        $public = realpath(dirname(__DIR__) . '/public');
        if ($directory === false || $public === false) {
            throw new RuntimeException('Private document directory is unavailable.');
        }
        $normalizedDirectory = str_replace('\\', '/', $directory);
        $normalizedPublic = str_replace('\\', '/', $public);
        if (stripos($normalizedDirectory . '/', $normalizedPublic . '/') === 0) {
            throw new RuntimeException('Private document directory must be outside the public folder.');
        }

        return $directory . DIRECTORY_SEPARATOR . $name;
    }
}
