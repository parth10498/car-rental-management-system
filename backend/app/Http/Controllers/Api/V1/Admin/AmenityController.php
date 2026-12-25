<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\AmenityDeleteRequest;
use App\Http\Requests\Admin\AmenityIndexRequest;
use App\Http\Requests\Admin\AmenityStoreRequest;
use App\Http\Requests\Admin\AmenityUpdateRequest;
use App\Http\Resources\AmenityResource;
use App\Models\Amenity;
use App\Services\AuditLogService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;

class AmenityController extends Controller
{
    public function __construct(private readonly AuditLogService $auditLog) {}

    public function index(AmenityIndexRequest $request): JsonResponse
    {
        $amenities = Amenity::query()->orderBy('name')->get();

        return ApiResponse::success(AmenityResource::collection($amenities)->resolve(), 'Amenities retrieved.');
    }

    public function store(AmenityStoreRequest $request): JsonResponse
    {
        $amenity = Amenity::query()->create($request->validated());
        $this->auditLog->record($request->user()->id, 'amenity.created', 'amenity', $amenity->id);

        return ApiResponse::success(new AmenityResource($amenity), 'Amenity created successfully.', 201);
    }

    public function update(AmenityUpdateRequest $request, int $id): JsonResponse
    {
        $amenity = Amenity::query()->findOrFail($id);
        $amenity->update($request->validated());
        $this->auditLog->record($request->user()->id, 'amenity.updated', 'amenity', $amenity->id);

        return ApiResponse::success(new AmenityResource($amenity->fresh()), 'Amenity updated successfully.');
    }

    public function destroy(AmenityDeleteRequest $request, int $id): JsonResponse
    {
        $amenity = Amenity::query()->findOrFail($id);
        $amenity->delete();
        $this->auditLog->record($request->user()->id, 'amenity.deleted', 'amenity', $id);

        return ApiResponse::success(null, 'Amenity deleted successfully.');
    }
}
