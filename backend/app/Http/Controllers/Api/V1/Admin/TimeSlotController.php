<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Exceptions\DomainConflictException;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\TimeSlotDeleteRequest;
use App\Http\Requests\Admin\TimeSlotIndexRequest;
use App\Http\Requests\Admin\TimeSlotStoreRequest;
use App\Http\Requests\Admin\TimeSlotUpdateRequest;
use App\Http\Resources\TimeSlotResource;
use App\Models\TimeSlot;
use App\Services\AuditLogService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;

class TimeSlotController extends Controller
{
    public function __construct(private readonly AuditLogService $auditLog) {}

    public function index(TimeSlotIndexRequest $request): JsonResponse
    {
        $slots = TimeSlot::query()
            ->withCount('cars')
            ->orderBy('sort_order')
            ->orderBy('hours')
            ->get();

        return ApiResponse::success(TimeSlotResource::collection($slots)->resolve(), 'Time slots retrieved.');
    }

    public function store(TimeSlotStoreRequest $request): JsonResponse
    {
        $slot = TimeSlot::query()->create($request->validated());
        $this->auditLog->record($request->user()->id, 'time_slot.created', 'time_slot', $slot->id);

        return ApiResponse::success(new TimeSlotResource($slot), 'Time slot created successfully.', 201);
    }

    public function update(TimeSlotUpdateRequest $request, int $id): JsonResponse
    {
        $slot = TimeSlot::query()->findOrFail($id);
        $slot->update($request->validated());
        $this->auditLog->record($request->user()->id, 'time_slot.updated', 'time_slot', $slot->id);

        return ApiResponse::success(new TimeSlotResource($slot->fresh()), 'Time slot updated successfully.');
    }

    public function destroy(TimeSlotDeleteRequest $request, int $id): JsonResponse
    {
        $slot = TimeSlot::query()->findOrFail($id);
        if ($slot->cars()->exists() || $slot->bookings()->exists()) {
            throw new DomainConflictException(
                'Cannot delete a time slot assigned to vehicles or bookings. Deactivate it instead.',
                'TIME_SLOT_IN_USE',
                [],
                null,
                409
            );
        }

        $slot->delete();
        $this->auditLog->record($request->user()->id, 'time_slot.deleted', 'time_slot', $id);

        return ApiResponse::success(null, 'Time slot deleted successfully.');
    }
}
