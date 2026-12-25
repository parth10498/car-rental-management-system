<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\CarImageDeleteRequest;
use App\Http\Requests\Admin\CarImageUpdateRequest;
use App\Http\Requests\Admin\CarImageUploadRequest;
use App\Http\Resources\CarImageResource;
use App\Models\Car;
use App\Models\CarImage;
use App\Services\FleetService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;

class CarImageController extends Controller
{
    public function __construct(private readonly FleetService $fleet) {}

    public function store(CarImageUploadRequest $request, Car $car): JsonResponse
    {
        $validated = $request->validated();
        $images = $this->fleet->uploadImages(
            $car,
            $request->file('images', []),
            $validated['alt_text'] ?? null,
            (bool) ($validated['is_primary'] ?? false),
            $request->user()->id
        );

        return ApiResponse::success(
            CarImageResource::collection($images)->resolve(),
            'Images uploaded successfully.',
            201
        );
    }

    public function update(CarImageUpdateRequest $request, Car $car, CarImage $image): JsonResponse
    {
        $updated = $this->fleet->updateImage($car, $image, $request->validated(), $request->user()->id);

        return ApiResponse::success(new CarImageResource($updated), 'Image updated successfully.');
    }

    public function destroy(CarImageDeleteRequest $request, Car $car, CarImage $image): JsonResponse
    {
        $this->fleet->deleteImage($car, $image, $request->user()->id);

        return ApiResponse::success(null, 'Image deleted successfully.');
    }
}
