<?php

namespace App\Support;

final class PhoneNormalizer
{
    public static function normalize(string $raw, bool $allowInternational = false): ?string
    {
        $cleaned = preg_replace('/[\s\-\(\)]+/', '', trim($raw));
        if ($cleaned === null || $cleaned === '') {
            return null;
        }

        // Indian 10-digit mobile starting 6-9
        if (preg_match('/^[6-9]\d{9}$/', $cleaned)) {
            return '+91'.$cleaned;
        }

        // Leading 0 + 10-digit Indian mobile
        if (preg_match('/^0([6-9]\d{9})$/', $cleaned, $matches)) {
            return '+91'.$matches[1];
        }

        // 91 + 10-digit Indian mobile
        if (preg_match('/^91([6-9]\d{9})$/', $cleaned, $matches)) {
            return '+91'.$matches[1];
        }

        // +91 + 10-digit Indian mobile
        if (preg_match('/^\+91([6-9]\d{9})$/', $cleaned, $matches)) {
            return '+91'.$matches[1];
        }

        if ($allowInternational && preg_match('/^\+[1-9]\d{7,14}$/', $cleaned)) {
            return $cleaned;
        }

        return null;
    }
}
