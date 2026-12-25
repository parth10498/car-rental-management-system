<?php

namespace App\Http\Resources;

use App\Services\PricingService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CarTimeSlotResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $hours = (int) ($this->timeSlot?->hours ?? 24);
        $dailyRate = $this->relationLoaded('car') && $this->car ? (string) $this->car->daily_rate : '0.00';
        $effectiveRate = PricingService::computeSlotRate($dailyRate, $hours, $this->rate);

        return [
            'id' => $this->id,
            'time_slot_id' => $this->time_slot_id,
            'name' => $this->timeSlot?->name,
            'slug' => $this->timeSlot?->slug,
            'hours' => $hours,
            'rate' => $this->rate,
            'effective_rate' => $effectiveRate,
        ];
    }
}
