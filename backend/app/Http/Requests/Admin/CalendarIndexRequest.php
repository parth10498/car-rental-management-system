<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class CalendarIndexRequest extends FormRequest
{
    public function authorize(): bool
    {
        return ($this->user()?->can('calendar.manage') ?? false)
            || ($this->user()?->can('bookings.view') ?? false);
    }

    public function rules(): array
    {
        return [
            'start' => ['nullable', 'date_format:Y-m-d'],
            'end' => ['nullable', 'date_format:Y-m-d', 'after_or_equal:start'],
            'car_id' => ['nullable', 'integer', 'exists:cars,id'],
        ];
    }
}
