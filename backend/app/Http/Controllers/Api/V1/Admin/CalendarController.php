<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Enums\BookingStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\CalendarIndexRequest;
use App\Models\AvailabilityBlock;
use App\Models\Booking;
use App\Services\SettingsService;
use App\Support\ApiResponse;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;

class CalendarController extends Controller
{
    public function __construct(private readonly SettingsService $settings) {}

    public function index(CalendarIndexRequest $request): JsonResponse
    {
        $filters = $request->validated();
        $tz = $this->settings->timezone();

        $start = $filters['start'] ?? CarbonImmutable::now($tz)->startOfMonth()->subDays(7)->toDateString();
        $end = $filters['end'] ?? CarbonImmutable::now($tz)->endOfMonth()->addDays(14)->toDateString();
        $carId = isset($filters['car_id']) ? (int) $filters['car_id'] : null;

        $bookings = Booking::query()
            ->with(['car:id,name,slug', 'occasion:id,name'])
            ->whereIn('status', [
                BookingStatus::Pending->value,
                BookingStatus::Confirmed->value,
                BookingStatus::Completed->value,
            ])
            ->where('start_date', '<=', $end)
            ->where('end_date', '>=', $start)
            ->when($carId, fn (Builder $q) => $q->where('car_id', $carId))
            ->orderBy('start_date')
            ->get();

        $blocks = AvailabilityBlock::query()
            ->with(['car:id,name,slug'])
            ->where('start_date', '<=', $end)
            ->where('end_date', '>=', $start)
            ->when($carId, fn (Builder $q) => $q->where('car_id', $carId))
            ->orderBy('start_date')
            ->get();

        $events = [];

        foreach ($bookings as $booking) {
            $endInclusive = CarbonImmutable::parse($booking->end_date->format('Y-m-d'), $tz);
            $timeSuffix = ($booking->pickup_time && $booking->end_time)
                ? " · {$booking->pickup_time}–{$booking->end_time}"
                : ($booking->slot_name_snapshot ? " · {$booking->slot_name_snapshot}" : '');
            $events[] = [
                'id' => "booking-{$booking->id}",
                'kind' => 'booking',
                'entity_id' => $booking->id,
                'reference' => $booking->reference,
                'status' => $booking->status->value,
                'car_id' => $booking->car_id,
                'car_name' => $booking->car?->name,
                'customer_name' => $booking->customer_name,
                'occasion_name' => $booking->occasion?->name,
                'pickup_time' => $booking->pickup_time,
                'end_time' => $booking->end_time,
                'slot_name' => $booking->slot_name_snapshot,
                'title' => "{$booking->car?->name} · {$booking->reference}{$timeSuffix} ({$booking->status->label()})",
                'start' => $booking->start_date->format('Y-m-d'),
                'end' => $endInclusive->addDay()->toDateString(), // FullCalendar all-day exclusive end
                'start_date' => $booking->start_date->format('Y-m-d'),
                'end_date' => $booking->end_date->format('Y-m-d'),
            ];
        }

        foreach ($blocks as $block) {
            $endInclusive = CarbonImmutable::parse($block->end_date->format('Y-m-d'), $tz);
            $events[] = [
                'id' => "block-{$block->id}",
                'kind' => 'block',
                'entity_id' => $block->id,
                'reference' => null,
                'status' => 'blocked',
                'car_id' => $block->car_id,
                'car_name' => $block->car?->name,
                'customer_name' => null,
                'occasion_name' => null,
                'reason' => $block->reason,
                'title' => "{$block->car?->name} · Blocked ({$block->reason})",
                'start' => $block->start_date->format('Y-m-d'),
                'end' => $endInclusive->addDay()->toDateString(),
                'start_date' => $block->start_date->format('Y-m-d'),
                'end_date' => $block->end_date->format('Y-m-d'),
            ];
        }

        return ApiResponse::success(['events' => $events], 'Calendar events retrieved.');
    }
}
