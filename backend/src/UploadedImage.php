<?php

declare(strict_types=1);

namespace EventSphere;

use finfo;
use Psr\Http\Message\UploadedFileInterface;

final class UploadedImage
{
    public const TYPES = ['image/jpeg', 'image/png', 'image/webp'];
    public const RULES = 'Choose a JPEG, PNG, or WebP image up to 3 MB and 24 megapixels, with sides no longer than 6000 pixels.';
    private const MAX_BYTES = 3 * 1024 * 1024;

    /** @return array{mime_type: string, content: string}|null */
    public static function read(mixed $file): ?array
    {
        if (!$file instanceof UploadedFileInterface || $file->getError() !== UPLOAD_ERR_OK) {
            return null;
        }
        $length = $file->getSize();
        if (!is_int($length) || $length < 1 || $length > self::MAX_BYTES) {
            return null;
        }

        $stream = $file->getStream();
        try {
            $bytes = $stream->getContents();
        } finally {
            $stream->close();
        }
        if (strlen($bytes) !== $length) {
            return null;
        }

        $mime = (new finfo(FILEINFO_MIME_TYPE))->buffer($bytes);
        $size = @getimagesizefromstring($bytes);
        if (!in_array($mime, self::TYPES, true) || $size === false || $mime !== $size['mime']
            || $size[0] < 1 || $size[1] < 1 || $size[0] > 6000 || $size[1] > 6000 || $size[0] * $size[1] > 24000000) {
            return null;
        }

        return ['mime_type' => $mime, 'content' => $bytes];
    }
}
