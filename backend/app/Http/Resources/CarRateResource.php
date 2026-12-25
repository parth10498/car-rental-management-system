<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CarRateResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'occasion_id' => $this->occasion_id,
            'occasion_name' => $this->whenLoaded('occasion', fn () => $this->occasion?->name),
            'occasion_slug' => $this->whenLoaded('occasion', fn () => $this->occasion?->slug),
            'daily_rate' => $this->daily_rate,
        ];
    }
}
