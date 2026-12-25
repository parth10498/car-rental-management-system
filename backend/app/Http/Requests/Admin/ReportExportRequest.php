<?php

namespace App\Http\Requests\Admin;

use App\Enums\BookingStatus;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ReportExportRequest extends FormRequest
{
    public function authorize(): bool
    {
        return ($this->user()?->can('reports.view') ?? false)
            || ($this->user()?->can('bookings.view') ?? false);
    }

    public function rules(): array
    {
        return [
            'status' => ['nullable', 'string', Rule::in(array_map(fn ($s) => $s->value, BookingStatus::cases()))],
            'car_id' => ['nullable', 'integer', 'exists:cars,id'],
            'from' => ['nullable', 'date_format:Y-m-d'],
            'to' => ['nullable', 'date_format:Y-m-d', 'after_or_equal:from'],
            'q' => ['nullable', 'string', 'max:100'],
        ];
    }
}
