<?php

namespace App\Http\Requests\Public;

use App\Models\Car;
use App\Services\SettingsService;
use App\Support\PhoneNormalizer;
use Illuminate\Foundation\Http\FormRequest;

class BookingStoreRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $maxKb = (int) config('booking.max_image_kb', 5120);

        return [
            'idempotency_key' => ['required', 'string', 'min:8', 'max:100'],
            'car_id' => ['required', 'integer', 'exists:cars,id'],
            'occasion_id' => ['required', 'integer', 'exists:occasions,id'],
            'time_slot_id' => ['nullable', 'integer', 'exists:time_slots,id'],
            'start_date' => ['required', 'date_format:Y-m-d'],
            'end_date' => ['required', 'date_format:Y-m-d', 'after_or_equal:start_date'],
            'pickup_time' => ['nullable', 'date_format:H:i'],
            'coupon_code' => ['nullable', 'string', 'max:50'],
            'customer_name' => ['required', 'string', 'min:2', 'max:100'],
            'email' => ['required', 'string', 'email:rfc', 'max:254'],
            'phone' => [
                'required',
                'string',
                'max:25',
                function (string $attribute, mixed $value, \Closure $fail): void {
                    $allowIntl = app(SettingsService::class)->allowInternationalPhone();
                    if (PhoneNormalizer::normalize((string) $value, $allowIntl) === null) {
                        $fail('Please enter a valid 10-digit Indian mobile number (+91).');
                    }
                },
            ],
            'pickup_address' => ['required', 'string', 'min:5', 'max:500'],
            'pickup_map_url' => ['nullable', 'string', 'max:500', 'url:http,https'],
            'dropoff_address' => ['nullable', 'string', 'max:500'],
            'notes' => ['nullable', 'string', 'max:1000'],
            'accepted_total' => ['nullable', 'numeric', 'min:0'],
            'accept_terms' => ['required', 'accepted'],
            'website' => ['nullable', 'max:0'], // spam honeypot
            'aadhaar_document' => ['nullable', 'file', 'mimetypes:image/jpeg,image/png,image/webp,application/pdf', "max:{$maxKb}"],
            'driving_license_document' => ['nullable', 'file', 'mimetypes:image/jpeg,image/png,image/webp,application/pdf', "max:{$maxKb}"],
        ];
    }

    protected function prepareForValidation(): void
    {
        $allowIntl = app(SettingsService::class)->allowInternationalPhone();
        $rawPhone = (string) $this->input('phone', '');
        $normalized = PhoneNormalizer::normalize($rawPhone, $allowIntl);

        $this->merge([
            'idempotency_key' => trim((string) ($this->header('Idempotency-Key') ?: $this->input('idempotency_key', ''))),
            'time_slot_id' => $this->filled('time_slot_id') ? $this->input('time_slot_id') : null,
            'pickup_time' => $this->filled('pickup_time') ? trim((string) $this->input('pickup_time')) : null,
            'coupon_code' => $this->filled('coupon_code') ? strtoupper(trim((string) $this->input('coupon_code'))) : null,
            'accepted_total' => $this->filled('accepted_total') ? $this->input('accepted_total') : null,
            'customer_name' => trim((string) $this->input('customer_name', '')),
            'email' => strtolower(trim((string) $this->input('email', ''))),
            'phone' => $normalized ?? trim($rawPhone),
            'pickup_address' => trim((string) $this->input('pickup_address', '')),
            'pickup_map_url' => $this->filled('pickup_map_url') ? trim((string) $this->input('pickup_map_url')) : null,
            'dropoff_address' => $this->filled('dropoff_address') ? trim((string) $this->input('dropoff_address')) : null,
            'notes' => $this->filled('notes') ? trim((string) $this->input('notes')) : null,
        ]);
    }

    public function withValidator($validator): void
    {
        $validator->after(function ($validator): void {
            if (! $this->filled('car_id')) {
                return;
            }
            $car = Car::query()->select(['id', 'driver_required'])->find((int) $this->input('car_id'));
            if ($car && ! $car->driver_required && ! $this->hasFile('driving_license_document')) {
                $validator->errors()->add(
                    'driving_license_document',
                    'Driving license document image is required when booking a self-drive vehicle without a driver.'
                );
            }
        });
    }

    public function messages(): array
    {
        return [
            'idempotency_key.required' => 'An Idempotency-Key header is required to submit a booking.',
            'accept_terms.accepted' => 'You must accept the terms and privacy policy before submitting.',
            'website.max' => 'Spam submission rejected.',
        ];
    }
}
