<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class AdminCarArchiveRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('cars.manage') ?? false;
    }

    public function rules(): array
    {
        return [];
    }
}
