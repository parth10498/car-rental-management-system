<?php

namespace App\Http\Requests\Admin;

use App\Services\SettingsService;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class SettingsUpdateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('settings.manage') ?? false;
    }

    public function rules(): array
    {
        return [
            'business_name' => ['sometimes', 'string', 'min:2', 'max:120'],
            'business_tagline' => ['sometimes', 'string', 'max:200'],
            'contact_phone' => ['sometimes', 'string', 'min:8', 'max:25'],
            'contact_email' => ['sometimes', 'string', 'email:rfc', 'max:254'],
            'whatsapp_number' => ['sometimes', 'string', 'min:8', 'max:25'],
            'business_address' => ['sometimes', 'string', 'max:500'],
            'timezone' => ['sometimes', 'timezone:all'],
            'currency' => ['sometimes', 'string', 'size:3'],
            'max_rental_days' => ['sometimes', 'integer', 'min:1', 'max:90'],
            'allow_international_phone' => ['sometimes', 'boolean'],
            'gst_percent' => ['sometimes', 'numeric', 'min:0', 'max:100'],
            'whatsapp_lead_webhook_enabled' => ['sometimes', 'boolean'],
            'whatsapp_lead_webhook_url' => ['sometimes', 'nullable', 'url:http,https', 'max:500'],
            'whatsapp_lead_webhook_secret' => ['sometimes', 'nullable', 'string', 'max:120'],
            'hero_title' => ['sometimes', 'string', 'max:200'],
            'hero_subtitle' => ['sometimes', 'string', 'max:500'],
            'about_content' => ['sometimes', 'string', 'max:5000'],
            'privacy_content' => ['sometimes', 'string', 'max:8000'],
            'terms_content' => ['sometimes', 'string', 'max:8000'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            if (! $this->boolean('whatsapp_lead_webhook_enabled')) {
                return;
            }

            $incomingUrl = $this->has('whatsapp_lead_webhook_url')
                ? trim((string) ($this->input('whatsapp_lead_webhook_url') ?? ''))
                : trim((string) (app(SettingsService::class)->get('whatsapp_lead_webhook_url', '') ?? ''));

            if ($incomingUrl === '') {
                $validator->errors()->add(
                    'whatsapp_lead_webhook_url',
                    'Please provide a valid Webhook URL before enabling WhatsApp auto-lead alerts.'
                );
            }
        });
    }
}
