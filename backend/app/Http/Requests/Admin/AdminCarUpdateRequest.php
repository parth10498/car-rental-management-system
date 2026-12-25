<?php

namespace App\Http\Requests\Admin;

use App\Enums\CarStatus;
use App\Enums\FuelType;
use App\Enums\TransmissionType;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class AdminCarUpdateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('cars.manage') ?? false;
    }

    public function rules(): array
    {
        $car = $this->route('car');
        $carId = is_object($car) ? $car->id : $car;

        return [
            'category_id' => ['sometimes', 'integer', 'exists:categories,id'],
            'name' => ['sometimes', 'string', 'min:2', 'max:150'],
            'slug' => ['sometimes', 'string', 'max:170', 'alpha_dash', Rule::unique('cars', 'slug')->ignore($carId)],
            'make' => ['sometimes', 'string', 'min:2', 'max:80'],
            'model' => ['sometimes', 'string', 'min:1', 'max:80'],
            'year' => ['nullable', 'integer', 'min:1920', 'max:2035'],
            'seats' => ['sometimes', 'integer', 'min:1', 'max:30'],
            'transmission' => ['sometimes', 'string', Rule::in(array_map(fn ($e) => $e->value, TransmissionType::cases()))],
            'fuel_type' => ['sometimes', 'string', Rule::in(array_map(fn ($e) => $e->value, FuelType::cases()))],
            'color' => ['sometimes', 'string', 'min:2', 'max:60'],
            'description' => ['nullable', 'string', 'max:4000'],
            'daily_rate' => ['sometimes', 'numeric', 'min:0', 'max:99999999.99'],
            'status' => ['sometimes', 'string', Rule::in(array_map(fn ($e) => $e->value, CarStatus::cases()))],
            'is_featured' => ['sometimes', 'boolean'],
            'driver_required' => ['sometimes', 'boolean'],
            'driver_id' => ['nullable', 'integer', 'exists:drivers,id'],
            'occasion_ids' => ['sometimes', 'array'],
            'occasion_ids.*' => ['integer', 'exists:occasions,id'],
            'amenity_ids' => ['sometimes', 'array'],
            'amenity_ids.*' => ['integer', 'exists:amenities,id'],
            'rates' => ['sometimes', 'array'],
            'rates.*.occasion_id' => ['required', 'integer', 'exists:occasions,id'],
            'rates.*.daily_rate' => ['required', 'numeric', 'min:0', 'max:99999999.99'],
            'time_slots' => ['sometimes', 'array'],
            'time_slots.*.time_slot_id' => ['required', 'integer', 'exists:time_slots,id'],
            'time_slots.*.rate' => ['nullable', 'numeric', 'min:0', 'max:99999999.99'],
        ];
    }

    protected function prepareForValidation(): void
    {
        if ($this->filled('slug')) {
            $this->merge(['slug' => Str::slug((string) $this->input('slug'))]);
        }
    }

    public function withValidator($validator): void
    {
        $validator->after(function ($validator): void {
            $car = $this->route('car');
            $effectiveRequired = $this->has('driver_required')
                ? $this->boolean('driver_required')
                : (bool) ($car?->driver_required ?? false);
            $effectiveDriverId = $this->has('driver_id')
                ? $this->input('driver_id')
                : $car?->driver_id;

            if ($effectiveRequired && empty($effectiveDriverId)) {
                $validator->errors()->add('driver_id', 'Please select a driver when driver is mandatory for this vehicle.');
            }
        });
    }
}
