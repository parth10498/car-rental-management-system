<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class DriverResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $isAdmin = ($request->user()?->can('cars.manage') ?? false) && $request->is('api/*/admin/*');

        $base = [
            'id' => $this->id,
            'name' => $this->name,
            'experience_years' => $this->experience_years,
            'languages' => $this->languages,
        ];

        if ($isAdmin) {
            return array_merge($base, [
                'phone' => $this->phone,
                'license_number' => $this->license_number,
                'has_license_document' => ! empty($this->license_document_path),
                'has_aadhaar_document' => ! empty($this->aadhaar_document_path),
                'notes' => $this->notes,
                'is_active' => $this->is_active,
                'cars_count' => $this->whenCounted('cars'),
            ]);
        }

        return $base;
    }
}
