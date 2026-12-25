<?php

namespace App\Exceptions;

use RuntimeException;

class DomainConflictException extends RuntimeException
{
    public function __construct(
        string $message,
        public readonly string $errorCode = 'CONFLICT',
        public readonly array $errors = [],
        public readonly mixed $data = null,
        public readonly int $statusCode = 409,
    ) {
        parent::__construct($message, $statusCode);
    }
}
