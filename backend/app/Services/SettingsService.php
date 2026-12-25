<?php

namespace App\Services;

use App\Models\Setting;
use Database\Seeders\SettingsSeeder;

class SettingsService
{
    public const PUBLIC_KEYS = [
        'business_name',
        'business_tagline',
        'contact_phone',
        'contact_email',
        'whatsapp_number',
        'business_address',
        'timezone',
        'currency',
        'max_rental_days',
        'allow_international_phone',
        'gst_percent',
        'hero_title',
        'hero_subtitle',
        'about_content',
        'privacy_content',
        'terms_content',
    ];

    public const ADMIN_KEYS = [
        'business_name',
        'business_tagline',
        'contact_phone',
        'contact_email',
        'whatsapp_number',
        'business_address',
        'timezone',
        'currency',
        'max_rental_days',
        'allow_international_phone',
        'gst_percent',
        'hero_title',
        'hero_subtitle',
        'about_content',
        'privacy_content',
        'terms_content',
        // Admin-only integration keys (never exposed on public /site-settings)
        'whatsapp_lead_webhook_enabled',
        'whatsapp_lead_webhook_url',
        'whatsapp_lead_webhook_secret',
    ];

    public function all(): array
    {
        $stored = Setting::query()->pluck('value', 'key')->all();

        $merged = SettingsSeeder::DEFAULTS;
        foreach (self::ADMIN_KEYS as $key) {
            if (array_key_exists($key, $stored)) {
                $merged[$key] = $stored[$key];
            }
        }

        return $merged;
    }

    public function publicSettings(): array
    {
        $all = $this->all();
        $result = [];

        foreach (self::PUBLIC_KEYS as $key) {
            $result[$key] = $all[$key] ?? null;
        }

        return $result;
    }

    public function get(string $key, mixed $default = null): mixed
    {
        $setting = Setting::query()->where('key', $key)->first();

        if ($setting !== null) {
            return $setting->value;
        }

        return SettingsSeeder::DEFAULTS[$key] ?? $default;
    }

    public function updateMany(array $values): array
    {
        foreach ($values as $key => $value) {
            if (! in_array($key, self::ADMIN_KEYS, true)) {
                continue;
            }

            $normalized = match ($key) {
                'whatsapp_lead_webhook_enabled' => (bool) $value,
                'whatsapp_lead_webhook_url', 'whatsapp_lead_webhook_secret' => trim((string) ($value ?? '')),
                default => $value,
            };

            Setting::query()->updateOrCreate(
                ['key' => $key],
                ['value' => $normalized]
            );
        }

        return $this->all();
    }

    public function timezone(): string
    {
        return (string) ($this->get('timezone') ?: config('booking.timezone', 'Asia/Kolkata'));
    }

    public function currency(): string
    {
        return (string) ($this->get('currency') ?: config('booking.currency', 'INR'));
    }

    public function maxRentalDays(): int
    {
        $val = (int) ($this->get('max_rental_days') ?: config('booking.max_rental_days', 30));

        return max(1, min(90, $val));
    }

    public function gstPercent(): float
    {
        $val = (float) ($this->get('gst_percent') ?? 0);

        return round(max(0.0, min(100.0, $val)), 2);
    }

    public function allowInternationalPhone(): bool
    {
        return (bool) $this->get('allow_international_phone', config('booking.allow_international_phone', false));
    }

    /**
     * @return array{enabled: bool, url: string, secret: string}
     */
    public function whatsappLeadWebhookConfig(): array
    {
        return [
            'enabled' => (bool) $this->get('whatsapp_lead_webhook_enabled', false),
            'url' => trim((string) ($this->get('whatsapp_lead_webhook_url', '') ?? '')),
            'secret' => trim((string) ($this->get('whatsapp_lead_webhook_secret', '') ?? '')),
        ];
    }
}
