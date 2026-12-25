<?php

namespace App\Services;

use App\Enums\BookingStatus;
use App\Exceptions\DomainConflictException;
use App\Models\AvailabilityBlock;
use App\Models\Booking;
use App\Models\Car;
use App\Models\CarReservedDate;
use Carbon\CarbonImmutable;
use Carbon\CarbonInterface;
use Illuminate\Validation\ValidationException;

class AvailabilityService
{
    public function __construct(private readonly SettingsService $settings) {}

    /**
     * Parse and validate business-local rental dates.
     *
     * @return array{start: CarbonImmutable, end: CarbonImmutable, days: int}
     */
    public function parseAndValidateDates(
        string $startDate,
        string $endDate,
        bool $allowPast = false,
        ?int $overrideMaxDays = null
    ): array {
        $tz = $this->settings->timezone();
        $today = CarbonImmutable::now($tz)->startOfDay();

        $start = CarbonImmutable::createFromFormat('Y-m-d', $startDate, $tz)?->startOfDay();
        $end = CarbonImmutable::createFromFormat('Y-m-d', $endDate, $tz)?->startOfDay();

        if (! $start || ! $end || $start->format('Y-m-d') !== $startDate || $end->format('Y-m-d') !== $endDate) {
            throw ValidationException::withMessages([
                'start_date' => ['Invalid date format. Expected YYYY-MM-DD.'],
            ]);
        }

        if (! $allowPast && $start->lt($today)) {
            throw ValidationException::withMessages([
                'start_date' => ['Start date cannot be in the past.'],
            ]);
        }

        if ($end->lt($start)) {
            throw ValidationException::withMessages([
                'end_date' => ['End date must be on or after the start date.'],
            ]);
        }

        $days = (int) $start->diffInDays($end) + 1;
        $maxDays = $overrideMaxDays ?? $this->settings->maxRentalDays();

        if ($days > $maxDays) {
            throw ValidationException::withMessages([
                'end_date' => ["Rental duration cannot exceed {$maxDays} days."],
            ]);
        }

        $maxAdvance = (int) config('booking.max_advance_days', 365);
        if (! $allowPast && $start->gt($today->addDays($maxAdvance))) {
            throw ValidationException::withMessages([
                'start_date' => ["Bookings cannot be requested more than {$maxAdvance} days in advance."],
            ]);
        }

        return [
            'start' => $start,
            'end' => $end,
            'days' => $days,
        ];
    }

    /**
     * @return list<string>
     */
    public function enumerateDates(string $startDate, string $endDate): array
    {
        $tz = $this->settings->timezone();
        $start = CarbonImmutable::createFromFormat('Y-m-d', $startDate, $tz)->startOfDay();
        $end = CarbonImmutable::createFromFormat('Y-m-d', $endDate, $tz)->startOfDay();

        $dates = [];
        for ($cursor = $start; $cursor->lte($end); $cursor = $cursor->addDay()) {
            $dates[] = $cursor->toDateString();
        }

        return $dates;
    }

    /**
     * Resolve exact pickup/return window in business timezone and UTC.
     *
     * @return array{
     *   start_local: CarbonImmutable,
     *   end_local: CarbonImmutable,
     *   start_at_utc: CarbonImmutable,
     *   end_at_utc: CarbonImmutable,
     *   pickup_time: string|null,
     *   end_time: string|null,
     *   effective_end_date: string,
     *   billing_units: int|null,
     *   is_full_day: bool
     * }
     */
    public function resolveTimeWindow(
        string $startDate,
        string $endDate,
        ?int $slotHours = null,
        ?string $pickupTime = null
    ): array {
        $tz = $this->settings->timezone();

        if ($slotHours !== null && $slotHours > 0) {
            if ($slotHours >= 24 && $pickupTime === null) {
                $startLocal = CarbonImmutable::createFromFormat('Y-m-d H:i:s', "{$startDate} 00:00:00", $tz);
                $endLocal = CarbonImmutable::createFromFormat('Y-m-d H:i:s', "{$endDate} 23:59:59", $tz);

                return [
                    'start_local' => $startLocal,
                    'end_local' => $endLocal,
                    'start_at_utc' => $startLocal->utc(),
                    'end_at_utc' => $endLocal->utc(),
                    'pickup_time' => null,
                    'end_time' => null,
                    'effective_end_date' => $endDate,
                    'billing_units' => null,
                    'is_full_day' => true,
                ];
            }

            $effectivePickup = $pickupTime ?: '10:00';
            $startLocal = CarbonImmutable::createFromFormat('Y-m-d H:i', "{$startDate} {$effectivePickup}", $tz);
            $singleSlotEndLocal = $startLocal->addHours($slotHours);
            $computedSingleEndDate = ($singleSlotEndLocal->format('H:i:s') === '00:00:00' && $singleSlotEndLocal->gt($startLocal))
                ? $singleSlotEndLocal->subSecond()->toDateString()
                : $singleSlotEndLocal->toDateString();

            // Treat a package window that ends on or before start + slotHours (including cross-midnight) as 1 slot package.
            if ($endDate <= $computedSingleEndDate) {
                return [
                    'start_local' => $startLocal,
                    'end_local' => $singleSlotEndLocal,
                    'start_at_utc' => $startLocal->utc(),
                    'end_at_utc' => $singleSlotEndLocal->utc(),
                    'pickup_time' => $startLocal->format('H:i'),
                    'end_time' => $singleSlotEndLocal->format('H:i'),
                    'effective_end_date' => $computedSingleEndDate,
                    'billing_units' => 1,
                    'is_full_day' => $slotHours >= 24,
                ];
            }

            $endLocal = CarbonImmutable::createFromFormat('Y-m-d H:i', "{$endDate} {$effectivePickup}", $tz)
                ->addHours($slotHours);
            $actualEndDate = ($endLocal->format('H:i:s') === '00:00:00' && $endLocal->gt($startLocal))
                ? $endLocal->subSecond()->toDateString()
                : $endLocal->toDateString();

            return [
                'start_local' => $startLocal,
                'end_local' => $endLocal,
                'start_at_utc' => $startLocal->utc(),
                'end_at_utc' => $endLocal->utc(),
                'pickup_time' => $startLocal->format('H:i'),
                'end_time' => $endLocal->format('H:i'),
                'effective_end_date' => $actualEndDate,
                'billing_units' => null,
                'is_full_day' => $slotHours >= 24,
            ];
        }

        $startLocal = CarbonImmutable::createFromFormat('Y-m-d H:i:s', "{$startDate} 00:00:00", $tz);
        $endLocal = CarbonImmutable::createFromFormat('Y-m-d H:i:s', "{$endDate} 23:59:59", $tz);

        return [
            'start_local' => $startLocal,
            'end_local' => $endLocal,
            'start_at_utc' => $startLocal->utc(),
            'end_at_utc' => $endLocal->utc(),
            'pickup_time' => $pickupTime,
            'end_time' => null,
            'effective_end_date' => $endDate,
            'billing_units' => null,
            'is_full_day' => true,
        ];
    }

    /**
     * Return unavailable Y-m-d dates for a car within the given inclusive window.
     *
     * @return list<string>
     */
    public function getUnavailableDates(Car $car, string $fromDate, string $toDate): array
    {
        return CarReservedDate::query()
            ->where('car_id', $car->id)
            ->whereBetween('reserved_date', [$fromDate, $toDate])
            ->orderBy('reserved_date')
            ->pluck('reserved_date')
            ->map(fn ($d) => $d instanceof CarbonImmutable || $d instanceof CarbonInterface
                ? $d->format('Y-m-d')
                : (string) $d)
            ->values()
            ->all();
    }

    /**
     * Return PII-free busy time windows (confirmed bookings & blocks) so guests see exact busy hours.
     *
     * @return list<array<string, mixed>>
     */
    public function getUnavailableWindows(Car $car, string $fromDate, string $toDate): array
    {
        $tz = $this->settings->timezone();
        $rangeStartUtc = CarbonImmutable::createFromFormat('Y-m-d H:i:s', "{$fromDate} 00:00:00", $tz)->utc();
        $rangeEndUtc = CarbonImmutable::createFromFormat('Y-m-d H:i:s', "{$toDate} 23:59:59", $tz)->utc();

        $windows = [];

        $bookings = Booking::query()
            ->where('car_id', $car->id)
            ->where('status', BookingStatus::Confirmed->value)
            ->where(function ($q) use ($fromDate, $toDate, $rangeStartUtc, $rangeEndUtc): void {
                $q->where(function ($w) use ($rangeStartUtc, $rangeEndUtc): void {
                    $w->whereNotNull('start_at')
                        ->where('start_at', '<=', $rangeEndUtc)
                        ->where('end_at', '>=', $rangeStartUtc);
                })->orWhere(function ($d) use ($fromDate, $toDate): void {
                    $d->whereNull('start_at')
                        ->where('start_date', '<=', $toDate)
                        ->where('end_date', '>=', $fromDate);
                });
            })
            ->orderBy('start_date')
            ->orderBy('start_at')
            ->get();

        foreach ($bookings as $booking) {
            if ($booking->start_at && $booking->end_at) {
                $startLocal = CarbonImmutable::instance($booking->start_at)->setTimezone($tz);
                $endLocal = CarbonImmutable::instance($booking->end_at)->setTimezone($tz);
            } else {
                $startLocal = CarbonImmutable::createFromFormat('Y-m-d H:i:s', $booking->start_date->format('Y-m-d').' 00:00:00', $tz);
                $endLocal = CarbonImmutable::createFromFormat('Y-m-d H:i:s', $booking->end_date->format('Y-m-d').' 23:59:59', $tz);
            }

            $isFullDay = $booking->slot_hours_snapshot === null || $booking->slot_hours_snapshot >= 24;
            $windows[] = [
                'kind' => 'booking',
                'date' => $startLocal->toDateString(),
                'end_date' => $endLocal->format('H:i:s') === '00:00:00' && $endLocal->gt($startLocal)
                    ? $endLocal->subSecond()->toDateString()
                    : $endLocal->toDateString(),
                'start_at' => $startLocal->toIso8601String(),
                'end_at' => $endLocal->toIso8601String(),
                'pickup_time' => $booking->pickup_time,
                'end_time' => $booking->end_time,
                'slot_name' => $booking->slot_name_snapshot,
                'is_full_day' => $isFullDay && $booking->pickup_time === null,
            ];
        }

        $blocks = AvailabilityBlock::query()
            ->where('car_id', $car->id)
            ->where('start_date', '<=', $toDate)
            ->where('end_date', '>=', $fromDate)
            ->orderBy('start_date')
            ->get();

        foreach ($blocks as $block) {
            $bStart = CarbonImmutable::createFromFormat('Y-m-d H:i:s', $block->start_date->format('Y-m-d').' 00:00:00', $tz);
            $bEnd = CarbonImmutable::createFromFormat('Y-m-d H:i:s', $block->end_date->format('Y-m-d').' 23:59:59', $tz);
            $windows[] = [
                'kind' => 'block',
                'date' => $bStart->toDateString(),
                'end_date' => $bEnd->toDateString(),
                'start_at' => $bStart->toIso8601String(),
                'end_at' => $bEnd->toIso8601String(),
                'pickup_time' => null,
                'end_time' => null,
                'slot_name' => 'Maintenance Block',
                'is_full_day' => true,
            ];
        }

        return $windows;
    }

    public function isRangeAvailable(int $carId, string $startDate, string $endDate): bool
    {
        return ! CarReservedDate::query()
            ->where('car_id', $carId)
            ->whereBetween('reserved_date', [$startDate, $endDate])
            ->exists();
    }

    public function isWindowAvailable(
        int $carId,
        string $startDate,
        string $endDate,
        ?CarbonImmutable $startAtUtc = null,
        ?CarbonImmutable $endAtUtc = null
    ): bool {
        try {
            $this->assertWindowAvailable($carId, $startDate, $endDate, $startAtUtc, $endAtUtc);

            return true;
        } catch (DomainConflictException) {
            return false;
        }
    }

    public function assertRangeAvailable(int $carId, string $startDate, string $endDate): void
    {
        $tz = $this->settings->timezone();
        $startAtUtc = CarbonImmutable::createFromFormat('Y-m-d H:i:s', "{$startDate} 00:00:00", $tz)->utc();
        $endAtUtc = CarbonImmutable::createFromFormat('Y-m-d H:i:s', "{$endDate} 23:59:59", $tz)->utc();

        $this->assertWindowAvailable($carId, $startDate, $endDate, $startAtUtc, $endAtUtc);
    }

    public function assertWindowAvailable(
        int $carId,
        string $startDate,
        string $endDate,
        ?CarbonImmutable $startAtUtc = null,
        ?CarbonImmutable $endAtUtc = null
    ): void {
        $tz = $this->settings->timezone();
        $startUtc = $startAtUtc ?? CarbonImmutable::createFromFormat('Y-m-d H:i:s', "{$startDate} 00:00:00", $tz)->utc();
        $endUtc = $endAtUtc ?? CarbonImmutable::createFromFormat('Y-m-d H:i:s', "{$endDate} 23:59:59", $tz)->utc();

        $startLocal = $startUtc->setTimezone($tz);
        $endLocal = $endUtc->setTimezone($tz);
        $spanStartDate = $startLocal->toDateString();
        $spanEndDate = ($endLocal->format('H:i:s') === '00:00:00' && $endLocal->gt($startLocal))
            ? $endLocal->subSecond()->toDateString()
            : $endLocal->toDateString();

        $reservedConflicts = CarReservedDate::query()
            ->where('car_id', $carId)
            ->whereBetween('reserved_date', [$spanStartDate, $spanEndDate])
            ->orderBy('reserved_date')
            ->pluck('reserved_date')
            ->map(fn ($d) => $d instanceof CarbonInterface ? $d->format('Y-m-d') : (string) $d)
            ->values()
            ->all();

        if ($reservedConflicts !== []) {
            throw new DomainConflictException(
                'The selected dates overlap an existing confirmed booking or availability block.',
                'DATE_CONFLICT',
                ['dates' => ['Conflict on: '.implode(', ', $reservedConflicts)]],
                ['conflicting_dates' => $reservedConflicts],
                409
            );
        }

        $windowConflict = Booking::query()
            ->where('car_id', $carId)
            ->where('status', BookingStatus::Confirmed->value)
            ->where(function ($q) use ($startUtc, $endUtc, $spanStartDate, $spanEndDate): void {
                $q->where(function ($w) use ($startUtc, $endUtc): void {
                    $w->whereNotNull('start_at')
                        ->where('start_at', '<', $endUtc)
                        ->where('end_at', '>', $startUtc);
                })->orWhere(function ($d) use ($spanStartDate, $spanEndDate): void {
                    $d->whereNull('start_at')
                        ->where('start_date', '<=', $spanEndDate)
                        ->where('end_date', '>=', $spanStartDate);
                });
            })
            ->orderBy('start_at')
            ->first();

        if ($windowConflict) {
            $tzLabel = $windowConflict->start_at && $windowConflict->end_at
                ? CarbonImmutable::instance($windowConflict->start_at)->setTimezone($tz)->format('d M H:i').' – '.CarbonImmutable::instance($windowConflict->end_at)->setTimezone($tz)->format('d M H:i')
                : $windowConflict->start_date->format('Y-m-d').' to '.$windowConflict->end_date->format('Y-m-d');

            throw new DomainConflictException(
                "The selected time window overlaps an existing confirmed booking ({$tzLabel}).",
                'DATE_CONFLICT',
                ['pickup_time' => ["Unavailable during {$tzLabel}"]],
                ['conflicting_window' => $tzLabel],
                409
            );
        }
    }
}
