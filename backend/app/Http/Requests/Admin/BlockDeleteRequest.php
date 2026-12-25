<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class BlockDeleteRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('calendar.manage') ?? false;
    }

    public function rules(): array
    {
        return [];
    }
}
