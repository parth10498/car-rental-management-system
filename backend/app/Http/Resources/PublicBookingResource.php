<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PublicBookingResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'reference' => $this->reference,
            'status' => $this->status?->value,
            'car_name' => $this->whenLoaded('car', fn () => $this->car?->name),
            'driver_required' => $this->whenLoaded('car', fn () => (bool) ($this->car?->driver_required ?? false)),
            'driver_name' => $this->whenLoaded('car', fn () => $this->car?->relationLoaded('driver') ? $this->car?->driver?->name : null),
            'occasion_name' => $this->whenLoaded('occasion', fn () => $this->occasion?->name),
            'pickup_address' => $this->pickup_address,
            'pickup_map_url' => $this->pickup_map_url,
            'has_aadhaar_document' => ! empty($this->aadhaar_document_path),
            'has_driving_license_document' => ! empty($this->driving_license_document_path),
            'time_slot_id' => $this->time_slot_id,
            'time_slot_name' => $this->slot_name_snapshot,
            'time_slot_hours' => $this->slot_hours_snapshot,
            'start_date' => $this->start_date?->format('Y-m-d'),
            'end_date' => $this->end_date?->format('Y-m-d'),
            'pickup_time' => $this->pickup_time,
            'end_time' => $this->end_time,
            'start_at' => $this->start_at?->toIso8601String(),
            'end_at' => $this->end_at?->toIso8601String(),
            'rental_days' => $this->rental_days,
            'daily_rate_snapshot' => $this->daily_rate_snapshot,
            'subtotal' => $this->subtotal,
            'gst_percent_snapshot' => $this->gst_percent_snapshot,
            'gst_amount' => $this->gst_amount,
            'fees' => $this->fees,
            'discount' => $this->discount,
            'coupon_code_snapshot' => $this->coupon_code_snapshot,
            'total' => $this->total,
            'currency' => $this->currency,
        ];
    }
}
