<?php

namespace App\Http\Requests\Admin;

use App\Enums\CarStatus;
use App\Enums\FuelType;
use App\Enums\TransmissionType;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class AdminCarStoreRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('cars.manage') ?? false;
    }

    public function rules(): array
    {
        return [
            'category_id' => ['required', 'integer', 'exists:categories,id'],
            'name' => ['required', 'string', 'min:2', 'max:150'],
            'slug' => ['nullable', 'string', 'max:170', 'alpha_dash', Rule::unique('cars', 'slug')],
            'make' => ['required', 'string', 'min:2', 'max:80'],
            'model' => ['required', 'string', 'min:1', 'max:80'],
            'year' => ['nullable', 'integer', 'min:1920', 'max:2035'],
            'seats' => ['required', 'integer', 'min:1', 'max:30'],
            'transmission' => ['required', 'string', Rule::in(array_map(fn ($e) => $e->value, TransmissionType::cases()))],
            'fuel_type' => ['required', 'string', Rule::in(array_map(fn ($e) => $e->value, FuelType::cases()))],
            'color' => ['required', 'string', 'min:2', 'max:60'],
            'description' => ['nullable', 'string', 'max:4000'],
            'daily_rate' => ['required', 'numeric', 'min:0', 'max:99999999.99'],
            'status' => ['required', 'string', Rule::in([CarStatus::Draft->value, CarStatus::Published->value])],
            'is_featured' => ['sometimes', 'boolean'],
            'driver_required' => ['sometimes', 'boolean'],
            'driver_id' => ['nullable', 'required_if:driver_required,true', 'integer', 'exists:drivers,id'],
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
}
