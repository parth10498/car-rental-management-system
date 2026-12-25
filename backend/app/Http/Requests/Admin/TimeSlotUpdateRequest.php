<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class TimeSlotUpdateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('cars.manage') ?? false;
    }

    public function rules(): array
    {
        $id = $this->route('id');

        return [
            'name' => ['sometimes', 'string', 'min:2', 'max:80'],
            'hours' => ['sometimes', 'integer', 'min:1', 'max:720', Rule::unique('time_slots', 'hours')->ignore($id)],
            'slug' => ['sometimes', 'string', 'max:100', 'alpha_dash', Rule::unique('time_slots', 'slug')->ignore($id)],
            'is_active' => ['sometimes', 'boolean'],
            'sort_order' => ['sometimes', 'integer', 'min:0', 'max:10000'],
        ];
    }

    protected function prepareForValidation(): void
    {
        if ($this->filled('slug')) {
            $this->merge(['slug' => Str::slug((string) $this->input('slug'))]);
        }
        if ($this->has('name')) {
            $this->merge(['name' => trim((string) $this->input('name'))]);
        }
    }
}
