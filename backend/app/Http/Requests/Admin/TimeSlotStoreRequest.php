<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class TimeSlotStoreRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('cars.manage') ?? false;
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'min:2', 'max:80'],
            'hours' => ['required', 'integer', 'min:1', 'max:720', Rule::unique('time_slots', 'hours')],
            'slug' => ['nullable', 'string', 'max:100', 'alpha_dash', Rule::unique('time_slots', 'slug')],
            'is_active' => ['sometimes', 'boolean'],
            'sort_order' => ['sometimes', 'integer', 'min:0', 'max:10000'],
        ];
    }

    protected function prepareForValidation(): void
    {
        $hours = $this->input('hours');
        $rawName = trim((string) $this->input('name', ''));
        if ($rawName === '' && is_numeric($hours)) {
            $rawName = ((int) $hours).' Hours';
        }

        $slug = $this->filled('slug')
            ? Str::slug((string) $this->input('slug'))
            : Str::slug($rawName);

        $this->merge([
            'name' => $rawName,
            'slug' => $slug,
            'sort_order' => $this->input('sort_order', is_numeric($hours) ? (int) $hours : 0),
        ]);
    }
}
