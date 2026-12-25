<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CarResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'category_id' => $this->category_id,
            'name' => $this->name,
            'slug' => $this->slug,
            'make' => $this->make,
            'model' => $this->model,
            'year' => $this->year,
            'seats' => $this->seats,
            'transmission' => $this->transmission?->value,
            'fuel_type' => $this->fuel_type?->value,
            'color' => $this->color,
            'description' => $this->description,
            'daily_rate' => $this->daily_rate,
            'status' => $this->status?->value,
            'is_featured' => $this->is_featured,
            'driver_required' => (bool) $this->driver_required,
            'driver_id' => $this->driver_id,
            'archived_at' => $this->archived_at?->toIso8601String(),
            'category' => $this->whenLoaded('category', fn () => new CategoryResource($this->category)),
            'driver' => $this->whenLoaded('driver', fn () => $this->driver ? new DriverResource($this->driver) : null),
            'images' => $this->whenLoaded('images', fn () => CarImageResource::collection($this->images)->resolve()),
            'occasions' => $this->whenLoaded('occasions', fn () => OccasionResource::collection($this->occasions)->resolve()),
            'amenities' => $this->whenLoaded('amenities', fn () => AmenityResource::collection($this->amenities)->resolve()),
            'rates' => $this->whenLoaded('rates', fn () => CarRateResource::collection($this->rates)->resolve()),
            'time_slots' => $this->whenLoaded('carTimeSlots', function () {
                $sorted = $this->carTimeSlots
                    ->filter(fn ($cts) => $cts->timeSlot !== null)
                    ->sortBy(fn ($cts) => [$cts->timeSlot->sort_order, $cts->timeSlot->hours])
                    ->values()
                    ->each(fn ($cts) => $cts->setRelation('car', $this->resource));

                return CarTimeSlotResource::collection($sorted)->resolve();
            }),
        ];
    }
}
