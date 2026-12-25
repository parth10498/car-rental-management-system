<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\BlockDeleteRequest;
use App\Http\Requests\Admin\BlockIndexRequest;
use App\Http\Requests\Admin\BlockStoreRequest;
use App\Http\Resources\AvailabilityBlockResource;
use App\Models\AvailabilityBlock;
use App\Services\BookingService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;

class BlockController extends Controller
{
    public function __construct(private readonly BookingService $bookings) {}

    public function index(BlockIndexRequest $request): JsonResponse
    {
        $filters = $request->validated();

        $blocks = AvailabilityBlock::query()
            ->with(['car:id,name,slug', 'creator:id,name'])
            ->when(! empty($filters['car_id']), fn ($q) => $q->where('car_id', (int) $filters['car_id']))
            ->orderByDesc('start_date')
            ->paginate((int) ($filters['per_page'] ?? 20));

        return ApiResponse::success(AvailabilityBlockResource::collection($blocks), 'Availability blocks retrieved.');
    }

    public function store(BlockStoreRequest $request): JsonResponse
    {
        $block = $this->bookings->createBlock($request->validated(), $request->user());

        return ApiResponse::success(new AvailabilityBlockResource($block), 'Availability block created.', 201);
    }

    public function destroy(BlockDeleteRequest $request, AvailabilityBlock $block): JsonResponse
    {
        $this->bookings->deleteBlock($block, $request->user());

        return ApiResponse::success(null, 'Availability block removed.');
    }
}
