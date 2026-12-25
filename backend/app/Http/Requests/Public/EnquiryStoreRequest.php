<?php

namespace App\Http\Requests\Public;

use App\Services\SettingsService;
use App\Support\PhoneNormalizer;
use Illuminate\Foundation\Http\FormRequest;

class EnquiryStoreRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'min:2', 'max:100'],
            'email' => ['required', 'string', 'email:rfc', 'max:254'],
            'phone' => [
                'nullable',
                'string',
                'max:25',
                function (string $attribute, mixed $value, \Closure $fail): void {
                    if ($value === null || $value === '') {
                        return;
                    }
                    $allowIntl = app(SettingsService::class)->allowInternationalPhone();
                    if (PhoneNormalizer::normalize((string) $value, $allowIntl) === null) {
                        $fail('Please enter a valid 10-digit Indian mobile number (+91).');
                    }
                },
            ],
            'message' => ['required', 'string', 'min:10', 'max:1000'],
            'website' => ['nullable', 'max:0'], // spam honeypot
        ];
    }

    protected function prepareForValidation(): void
    {
        $allowIntl = app(SettingsService::class)->allowInternationalPhone();
        $rawPhone = $this->filled('phone') ? (string) $this->input('phone') : null;
        $normalized = $rawPhone ? PhoneNormalizer::normalize($rawPhone, $allowIntl) : null;

        $this->merge([
            'name' => trim((string) $this->input('name', '')),
            'email' => strtolower(trim((string) $this->input('email', ''))),
            'phone' => $normalized ?? ($rawPhone ? trim($rawPhone) : null),
            'message' => trim((string) $this->input('message', '')),
        ]);
    }
}
