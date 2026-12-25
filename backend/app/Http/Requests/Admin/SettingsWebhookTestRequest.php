<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class SettingsWebhookTestRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('settings.manage') ?? false;
    }

    public function rules(): array
    {
        return [
            'url' => ['nullable', 'url:http,https', 'max:500'],
            'secret' => ['nullable', 'string', 'max:120'],
        ];
    }
}
