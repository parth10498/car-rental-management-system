<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AdminBookingResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'reference' => $this->reference,
            'car_id' => $this->car_id,
            'occasion_id' => $this->occasion_id,
            'time_slot_id' => $this->time_slot_id,
            'slot_name_snapshot' => $this->slot_name_snapshot,
            'slot_hours_snapshot' => $this->slot_hours_snapshot,
            'car' => $this->whenLoaded('car', fn () => [
                'id' => $this->car->id,
                'name' => $this->car->name,
                'slug' => $this->car->slug,
                'make' => $this->car->make,
                'model' => $this->car->model,
                'driver_required' => (bool) $this->car->driver_required,
                'driver' => $this->car->relationLoaded('driver') && $this->car->driver ? [
                    'id' => $this->car->driver->id,
                    'name' => $this->car->driver->name,
                    'phone' => $this->car->driver->phone,
                ] : null,
            ]),
            'occasion' => $this->whenLoaded('occasion', fn () => $this->occasion ? [
                'id' => $this->occasion->id,
                'name' => $this->occasion->name,
                'slug' => $this->occasion->slug,
            ] : null),
            'customer_name' => $this->customer_name,
            'email' => $this->email,
            'phone' => $this->phone,
            'start_date' => $this->start_date?->format('Y-m-d'),
            'end_date' => $this->end_date?->format('Y-m-d'),
            'pickup_time' => $this->pickup_time,
            'end_time' => $this->end_time,
            'start_at' => $this->start_at?->toIso8601String(),
            'end_at' => $this->end_at?->toIso8601String(),
            'pickup_address' => $this->pickup_address,
            'pickup_map_url' => $this->pickup_map_url,
            'has_aadhaar_document' => ! empty($this->aadhaar_document_path),
            'has_driving_license_document' => ! empty($this->driving_license_document_path),
            'dropoff_address' => $this->dropoff_address,
            'notes' => $this->notes,
            'status' => $this->status?->value,
            'daily_rate_snapshot' => $this->daily_rate_snapshot,
            'rental_days' => $this->rental_days,
            'subtotal' => $this->subtotal,
            'gst_percent_snapshot' => $this->gst_percent_snapshot,
            'gst_amount' => $this->gst_amount,
            'fees' => $this->fees,
            'discount' => $this->discount,
            'coupon_code_snapshot' => $this->coupon_code_snapshot,
            'total' => $this->total,
            'currency' => $this->currency,
            'confirmed_at' => $this->confirmed_at?->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
            'histories' => $this->whenLoaded('histories', fn () => BookingStatusHistoryResource::collection($this->histories)->resolve()),
        ];
    }
}
