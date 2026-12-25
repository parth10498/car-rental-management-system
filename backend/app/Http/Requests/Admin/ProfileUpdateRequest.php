<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ProfileUpdateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null && $this->user()->hasAnyRole(['admin', 'staff']);
    }

    public function rules(): array
    {
        $userId = $this->user()?->id;

        return [
            'name' => ['required', 'string', 'min:2', 'max:100'],
            'email' => [
                'required',
                'string',
                'email:rfc',
                'max:254',
                Rule::unique('users', 'email')->ignore($userId),
            ],
        ];
    }

    protected function prepareForValidation(): void
    {
        $merged = [];
        if ($this->has('name')) {
            $merged['name'] = trim((string) $this->input('name'));
        }
        if ($this->has('email')) {
            $merged['email'] = strtolower(trim((string) $this->input('email')));
        }
        if ($merged !== []) {
            $this->merge($merged);
        }
    }
}
