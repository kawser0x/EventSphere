<?php

declare(strict_types=1);

namespace EventSphere;

use DomainException;

final class BookingConflict extends DomainException
{
    public function __construct(public readonly string $errorCode, string $message, public readonly int $status = 409)
    {
        parent::__construct($message);
    }
}
