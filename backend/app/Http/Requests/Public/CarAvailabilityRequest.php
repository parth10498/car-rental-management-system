<?php

namespace App\Http\Requests\Public;

use App\Services\SettingsService;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Http\FormRequest;

class CarAvailabilityRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'start_date' => ['required', 'date_format:Y-m-d'],
            'end_date' => ['required', 'date_format:Y-m-d', 'after_or_equal:start_date'],
        ];
    }

    protected function prepareForValidation(): void
    {
        $tz = app(SettingsService::class)->timezone();
        $today = CarbonImmutable::now($tz)->toDateString();
        $defaultEnd = CarbonImmutable::now($tz)->addDays(90)->toDateString();

        $this->merge([
            'start_date' => $this->input('start_date') ?: $today,
            'end_date' => $this->input('end_date') ?: $defaultEnd,
        ]);
    }
}
