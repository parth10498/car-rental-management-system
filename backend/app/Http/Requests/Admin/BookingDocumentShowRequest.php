<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class BookingDocumentShowRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('bookings.view') ?? false;
    }

    public function rules(): array
    {
        return [];
    }
}
