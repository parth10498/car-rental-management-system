<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Exceptions\DomainConflictException;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\OccasionDeleteRequest;
use App\Http\Requests\Admin\OccasionIndexRequest;
use App\Http\Requests\Admin\OccasionStoreRequest;
use App\Http\Requests\Admin\OccasionUpdateRequest;
use App\Http\Resources\OccasionResource;
use App\Models\Occasion;
use App\Services\AuditLogService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;

class OccasionController extends Controller
{
    public function __construct(private readonly AuditLogService $auditLog) {}

    public function index(OccasionIndexRequest $request): JsonResponse
    {
        $occasions = Occasion::query()->withCount('cars')->orderBy('name')->get();

        return ApiResponse::success(OccasionResource::collection($occasions)->resolve(), 'Occasions retrieved.');
    }

    public function store(OccasionStoreRequest $request): JsonResponse
    {
        $occasion = Occasion::query()->create($request->validated());
        $this->auditLog->record($request->user()->id, 'occasion.created', 'occasion', $occasion->id);

        return ApiResponse::success(new OccasionResource($occasion), 'Occasion created successfully.', 201);
    }

    public function update(OccasionUpdateRequest $request, int $id): JsonResponse
    {
        $occasion = Occasion::query()->findOrFail($id);
        $occasion->update($request->validated());
        $this->auditLog->record($request->user()->id, 'occasion.updated', 'occasion', $occasion->id);

        return ApiResponse::success(new OccasionResource($occasion->fresh()), 'Occasion updated successfully.');
    }

    public function destroy(OccasionDeleteRequest $request, int $id): JsonResponse
    {
        $occasion = Occasion::query()->findOrFail($id);
        if ($occasion->cars()->exists() || $occasion->bookings()->exists() || $occasion->carRates()->exists()) {
            throw new DomainConflictException(
                'Cannot delete an occasion referenced by cars or bookings. Deactivate it instead.',
                'OCCASION_IN_USE',
                [],
                null,
                409
            );
        }

        $occasion->delete();
        $this->auditLog->record($request->user()->id, 'occasion.deleted', 'occasion', $id);

        return ApiResponse::success(null, 'Occasion deleted successfully.');
    }
}
