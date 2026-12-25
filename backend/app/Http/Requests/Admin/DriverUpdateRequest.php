<?php

namespace App\Http\Requests\Admin;

use App\Services\SettingsService;
use App\Support\PhoneNormalizer;
use Illuminate\Foundation\Http\FormRequest;

class DriverUpdateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('cars.manage') ?? false;
    }

    public function rules(): array
    {
        $maxKb = (int) config('booking.max_image_kb', 5120);

        return [
            'name' => ['sometimes', 'string', 'min:2', 'max:100'],
            'phone' => [
                'sometimes',
                'string',
                'max:25',
                function (string $attribute, mixed $value, \Closure $fail): void {
                    $allowIntl = app(SettingsService::class)->allowInternationalPhone();
                    if (PhoneNormalizer::normalize((string) $value, $allowIntl) === null) {
                        $fail('Please enter a valid 10-digit Indian mobile number (+91).');
                    }
                },
            ],
            'license_number' => ['nullable', 'string', 'max:50'],
            'experience_years' => ['nullable', 'integer', 'min:0', 'max:70'],
            'languages' => ['nullable', 'string', 'max:200'],
            'notes' => ['nullable', 'string', 'max:1000'],
            'is_active' => ['sometimes', 'boolean'],
            'license_document' => ['nullable', 'file', 'mimetypes:image/jpeg,image/png,image/webp,application/pdf', "max:{$maxKb}"],
            'aadhaar_document' => ['nullable', 'file', 'mimetypes:image/jpeg,image/png,image/webp,application/pdf', "max:{$maxKb}"],
        ];
    }

    protected function prepareForValidation(): void
    {
        $merged = [];
        if ($this->has('name')) {
            $merged['name'] = trim((string) $this->input('name'));
        }
        if ($this->has('phone')) {
            $allowIntl = app(SettingsService::class)->allowInternationalPhone();
            $rawPhone = (string) $this->input('phone', '');
            $merged['phone'] = PhoneNormalizer::normalize($rawPhone, $allowIntl) ?? trim($rawPhone);
        }
        if ($this->has('license_number')) {
            $merged['license_number'] = $this->filled('license_number') ? strtoupper(trim((string) $this->input('license_number'))) : null;
        }
        if ($this->has('languages')) {
            $merged['languages'] = $this->filled('languages') ? trim((string) $this->input('languages')) : null;
        }
        if ($this->has('notes')) {
            $merged['notes'] = $this->filled('notes') ? trim((string) $this->input('notes')) : null;
        }
        if ($this->has('is_active')) {
            $boolVal = filter_var($this->input('is_active'), FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
            if ($boolVal !== null) {
                $merged['is_active'] = $boolVal;
            }
        }

        if ($merged !== []) {
            $this->merge($merged);
        }
    }
}
