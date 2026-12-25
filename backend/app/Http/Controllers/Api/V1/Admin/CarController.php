<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\AdminCarArchiveRequest;
use App\Http\Requests\Admin\AdminCarIndexRequest;
use App\Http\Requests\Admin\AdminCarShowRequest;
use App\Http\Requests\Admin\AdminCarStoreRequest;
use App\Http\Requests\Admin\AdminCarUpdateRequest;
use App\Http\Resources\CarResource;
use App\Models\Car;
use App\Services\FleetService;
use App\Support\ApiResponse;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;

class CarController extends Controller
{
    public function __construct(private readonly FleetService $fleet) {}

    public function index(AdminCarIndexRequest $request): JsonResponse
    {
        $filters = $request->validated();

        $query = Car::query()
            ->with(['category', 'driver', 'images', 'occasions', 'amenities', 'rates.occasion', 'carTimeSlots.timeSlot']);

        if (empty($filters['include_archived']) && empty($filters['status'])) {
            $query->notArchived();
        }

        if (! empty($filters['status'])) {
            $query->where('status', $filters['status']);
        }

        if (! empty($filters['category_id'])) {
            $query->where('category_id', (int) $filters['category_id']);
        }

        if (! empty($filters['q'])) {
            $term = $filters['q'];
            $query->where(function (Builder $sub) use ($term): void {
                $sub->where('name', 'like', "%{$term}%")
                    ->orWhere('make', 'like', "%{$term}%")
                    ->orWhere('model', 'like', "%{$term}%")
                    ->orWhere('slug', 'like', "%{$term}%");
            });
        }

        $cars = $query->orderByDesc('id')->paginate((int) ($filters['per_page'] ?? 15));

        return ApiResponse::success(CarResource::collection($cars), 'Admin fleet retrieved.');
    }

    public function store(AdminCarStoreRequest $request): JsonResponse
    {
        $car = $this->fleet->createCar($request->validated(), $request->user()->id);

        return ApiResponse::success(new CarResource($car), 'Vehicle created successfully.', 201);
    }

    public function show(AdminCarShowRequest $request, Car $car): JsonResponse
    {
        $car->load(['category', 'driver', 'images', 'occasions', 'amenities', 'rates.occasion', 'carTimeSlots.timeSlot']);

        return ApiResponse::success(new CarResource($car), 'Vehicle retrieved.');
    }

    public function update(AdminCarUpdateRequest $request, Car $car): JsonResponse
    {
        $updated = $this->fleet->updateCar($car, $request->validated(), $request->user()->id);

        return ApiResponse::success(new CarResource($updated), 'Vehicle updated successfully.');
    }

    public function destroy(AdminCarArchiveRequest $request, Car $car): JsonResponse
    {
        $archived = $this->fleet->archiveCar($car, $request->user()->id);

        return ApiResponse::success(new CarResource($archived), 'Vehicle archived successfully.');
    }
}
