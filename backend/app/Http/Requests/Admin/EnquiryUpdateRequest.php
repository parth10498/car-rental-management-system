<?php

namespace App\Http\Requests\Admin;

use App\Enums\EnquiryStatus;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class EnquiryUpdateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('enquiries.manage') ?? false;
    }

    public function rules(): array
    {
        return [
            'status' => ['required', 'string', Rule::in(array_map(fn ($s) => $s->value, EnquiryStatus::cases()))],
        ];
    }
}
