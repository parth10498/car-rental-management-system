<?php

namespace App\Http\Controllers\Api\V1\Public;

use App\Http\Controllers\Controller;
use App\Http\Requests\Public\CarAvailabilityRequest;
use App\Http\Requests\Public\CarIndexRequest;
use App\Http\Requests\Public\CarQuoteRequest;
use App\Http\Requests\Public\CarShowRequest;
use App\Http\Resources\CarResource;
use App\Models\Car;
use App\Models\Occasion;
use App\Models\TimeSlot;
use App\Services\AvailabilityService;
use App\Services\PricingService;
use App\Support\ApiResponse;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Validation\ValidationException;

class CarController extends Controller
{
    public function __construct(
        private readonly AvailabilityService $availability,
        private readonly PricingService $pricing,
    ) {}

    public function index(CarIndexRequest $request): JsonResponse
    {
        $filters = $request->validated();

        $query = Car::query()
            ->published()
            ->with([
                'category',
                'driver',
                'images',
                'occasions' => fn ($q) => $q->where('is_active', true),
                'amenities',
                'rates.occasion',
                'carTimeSlots' => fn ($q) => $q->whereHas('timeSlot', fn ($ts) => $ts->where('is_active', true))->with('timeSlot'),
            ]);

        if (! empty($filters['q'])) {
            $term = $filters['q'];
            $query->where(function (Builder $sub) use ($term): void {
                $sub->where('name', 'like', "%{$term}%")
                    ->orWhere('make', 'like', "%{$term}%")
                    ->orWhere('model', 'like', "%{$term}%");
            });
        }

        if (! empty($filters['category'])) {
            $slugs = array_values(array_filter(array_map('trim', explode(',', (string) $filters['category']))));
            if ($slugs !== []) {
                $query->whereHas('category', fn (Builder $q) => $q->whereIn('slug', $slugs)->where('is_active', true));
            }
        }

        if (! empty($filters['occasion'])) {
            $occ = $filters['occasion'];
            $query->whereHas('occasions', fn (Builder $q) => $q->where('slug', $occ)->where('is_active', true));
        }

        if (! empty($filters['time_slot'])) {
            $slotFilter = $filters['time_slot'];
            $query->whereHas('carTimeSlots.timeSlot', fn (Builder $q) => $q->where('slug', $slotFilter)->where('is_active', true));
        }

        if (! empty($filters['seats'])) {
            $query->where('seats', '>=', (int) $filters['seats']);
        }

        if (isset($filters['min_price'])) {
            $query->where('daily_rate', '>=', $filters['min_price']);
        }

        if (isset($filters['max_price'])) {
            $query->where('daily_rate', '<=', $filters['max_price']);
        }

        if (array_key_exists('featured', $filters)) {
            $query->where('is_featured', (bool) $filters['featured']);
        }

        if (! empty($filters['start_date']) && ! empty($filters['end_date'])) {
            $parsed = $this->availability->parseAndValidateDates($filters['start_date'], $filters['end_date']);
            $start = $parsed['start']->toDateString();
            $end = $parsed['end']->toDateString();

            $query->whereDoesntHave('reservedDates', function (Builder $q) use ($start, $end): void {
                $q->whereBetween('reserved_date', [$start, $end]);
            });
        }

        match ($filters['sort'] ?? 'featured') {
            'price_asc' => $query->orderBy('daily_rate')->orderBy('id'),
            'price_desc' => $query->orderByDesc('daily_rate')->orderBy('id'),
            'name_asc' => $query->orderBy('name')->orderBy('id'),
            'name_desc' => $query->orderByDesc('name')->orderBy('id'),
            default => $query->orderByDesc('is_featured')->orderBy('daily_rate')->orderBy('id'),
        };

        $perPage = (int) ($filters['per_page'] ?? 12);
        $cars = $query->paginate($perPage);

        return ApiResponse::success(CarResource::collection($cars), 'Cars retrieved.');
    }

    public function show(CarShowRequest $request, string $slug): JsonResponse
    {
        $car = Car::query()
            ->published()
            ->where('slug', $slug)
            ->with([
                'category',
                'driver',
                'images',
                'occasions' => fn ($q) => $q->where('is_active', true),
                'amenities',
                'rates.occasion',
                'carTimeSlots' => fn ($q) => $q->whereHas('timeSlot', fn ($ts) => $ts->where('is_active', true))->with('timeSlot'),
            ])
            ->firstOrFail();

        return ApiResponse::success(new CarResource($car), 'Car details retrieved.');
    }

    public function availability(CarAvailabilityRequest $request, string $slug): JsonResponse
    {
        $car = Car::query()->published()->where('slug', $slug)->firstOrFail();
        $validated = $request->validated();

        $parsed = $this->availability->parseAndValidateDates(
            $validated['start_date'],
            $validated['end_date'],
            allowPast: false,
            overrideMaxDays: 365
        );

        $unavailable = $this->availability->getUnavailableDates(
            $car,
            $parsed['start']->toDateString(),
            $parsed['end']->toDateString()
        );
        $unavailableWindows = $this->availability->getUnavailableWindows(
            $car,
            $parsed['start']->toDateString(),
            $parsed['end']->toDateString()
        );

        return ApiResponse::success([
            'car_id' => $car->id,
            'slug' => $car->slug,
            'start_date' => $parsed['start']->toDateString(),
            'end_date' => $parsed['end']->toDateString(),
            'unavailable_dates' => $unavailable,
            'unavailable_windows' => $unavailableWindows,
        ], 'Availability retrieved.');
    }

    public function quote(CarQuoteRequest $request, string $slug): JsonResponse
    {
        $car = Car::query()->published()->where('slug', $slug)->firstOrFail();
        $validated = $request->validated();

        $occasionId = isset($validated['occasion_id']) ? (int) $validated['occasion_id'] : null;
        if ($occasionId !== null) {
            $occasionValid = Occasion::query()->active()->whereKey($occasionId)->exists()
                && $car->occasions()->where('occasions.id', $occasionId)->exists();

            if (! $occasionValid) {
                throw ValidationException::withMessages([
                    'occasion_id' => ['Selected occasion is not active or supported for this car.'],
                ]);
            }
        }

        $timeSlotId = isset($validated['time_slot_id']) ? (int) $validated['time_slot_id'] : null;
        if ($timeSlotId !== null) {
            $slotValid = TimeSlot::query()->active()->whereKey($timeSlotId)->exists()
                && $car->carTimeSlots()->where('time_slot_id', $timeSlotId)->exists();

            if (! $slotValid) {
                throw ValidationException::withMessages([
                    'time_slot_id' => ['Selected time slot is not active or supported for this car.'],
                ]);
            }
        }

        $quote = $this->pricing->calculateQuote(
            $car,
            $validated['start_date'],
            $validated['end_date'],
            $occasionId,
            '0.00',
            '0.00',
            $timeSlotId,
            $validated['pickup_time'] ?? null,
            $validated['coupon_code'] ?? null
        );

        $quote['is_available'] = $this->availability->isWindowAvailable(
            $car->id,
            $quote['start_date'],
            $quote['end_date'],
            $quote['start_at_utc'],
            $quote['end_at_utc']
        );
        unset($quote['start_at_utc'], $quote['end_at_utc']);

        return ApiResponse::success($quote, 'Quote calculated.');
    }
}
