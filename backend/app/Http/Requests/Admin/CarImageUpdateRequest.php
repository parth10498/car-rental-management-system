<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class CarImageUpdateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('cars.manage') ?? false;
    }

    public function rules(): array
    {
        return [
            'alt_text' => ['sometimes', 'string', 'min:2', 'max:200'],
            'sort_order' => ['sometimes', 'integer', 'min:0', 'max:999'],
            'is_primary' => ['sometimes', 'boolean'],
        ];
    }
}
