<?php

namespace App\Services;

use App\Enums\BookingStatus;
use App\Enums\EnquiryStatus;
use App\Models\Booking;
use App\Models\Car;
use App\Models\CarReservedDate;
use App\Models\Enquiry;
use App\Support\CsvSanitizer;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;

class ReportService
{
    public function __construct(private readonly SettingsService $settings) {}

    public function dashboardMetrics(): array
    {
        $tz = $this->settings->timezone();
        $today = CarbonImmutable::now($tz)->toDateString();
        $monthStart = CarbonImmutable::now($tz)->startOfMonth()->toDateString();
        $monthEnd = CarbonImmutable::now($tz)->endOfMonth()->toDateString();

        $totalCars = Car::query()->notArchived()->count();
        $publishedCars = Car::query()->published()->count();

        $pendingCount = Booking::query()->where('status', BookingStatus::Pending->value)->count();
        $confirmedCount = Booking::query()->where('status', BookingStatus::Confirmed->value)->count();
        $upcomingPickupsCount = Booking::query()
            ->where('status', BookingStatus::Confirmed->value)
            ->where('start_date', '>=', $today)
            ->where('start_date', '<=', CarbonImmutable::now($tz)->addDays(7)->toDateString())
            ->count();

        $newEnquiriesCount = Enquiry::query()->where('status', EnquiryStatus::New->value)->count();

        $estimatedMonthValue = Booking::query()
            ->whereIn('status', [BookingStatus::Confirmed->value, BookingStatus::Completed->value])
            ->where('start_date', '<=', $monthEnd)
            ->where('end_date', '>=', $monthStart)
            ->sum('total');

        $upcomingPickups = Booking::query()
            ->with(['car:id,name,slug', 'occasion:id,name'])
            ->where('status', BookingStatus::Confirmed->value)
            ->where('start_date', '>=', $today)
            ->orderBy('start_date')
            ->limit(5)
            ->get();

        $recentPending = Booking::query()
            ->with(['car:id,name,slug', 'occasion:id,name'])
            ->where('status', BookingStatus::Pending->value)
            ->latest('id')
            ->limit(5)
            ->get();

        return [
            'counts' => [
                'total_cars' => $totalCars,
                'published_cars' => $publishedCars,
                'pending_bookings' => $pendingCount,
                'confirmed_bookings' => $confirmedCount,
                'upcoming_pickups' => $upcomingPickupsCount,
                'new_enquiries' => $newEnquiriesCount,
            ],
            'estimated_confirmed_value_month' => number_format((float) $estimatedMonthValue, 2, '.', ''),
            'currency' => $this->settings->currency(),
            'upcoming_pickups' => $upcomingPickups,
            'recent_pending' => $recentPending,
        ];
    }

    public function reportSummary(?string $fromDate, ?string $toDate, ?int $carId = null): array
    {
        $tz = $this->settings->timezone();
        $from = $fromDate ?: CarbonImmutable::now($tz)->startOfMonth()->toDateString();
        $to = $toDate ?: CarbonImmutable::now($tz)->endOfMonth()->toDateString();

        $baseQuery = Booking::query()
            ->where('start_date', '<=', $to)
            ->where('end_date', '>=', $from)
            ->when($carId, fn (Builder $q) => $q->where('car_id', $carId));

        $statusBreakdown = (clone $baseQuery)
            ->select('status', DB::raw('COUNT(*) as count'), DB::raw('COALESCE(SUM(total), 0) as total_value'))
            ->groupBy('status')
            ->get()
            ->mapWithKeys(fn ($row) => [
                $row->status instanceof BookingStatus ? $row->status->value : (string) $row->status => [
                    'count' => (int) $row->count,
                    'total_value' => number_format((float) $row->total_value, 2, '.', ''),
                ],
            ])
            ->all();

        $confirmedBookingValue = (clone $baseQuery)
            ->whereIn('status', [BookingStatus::Confirmed->value, BookingStatus::Completed->value])
            ->sum('total');

        $windowDays = (int) CarbonImmutable::parse($from, $tz)->diffInDays(CarbonImmutable::parse($to, $tz)) + 1;

        $cars = Car::query()
            ->notArchived()
            ->when($carId, fn (Builder $q) => $q->whereKey($carId))
            ->get(['id', 'name', 'slug', 'status']);

        $reservedCounts = CarReservedDate::query()
            ->whereBetween('reserved_date', [$from, $to])
            ->whereNotNull('booking_id')
            ->when($carId, fn (Builder $q) => $q->where('car_id', $carId))
            ->select('car_id', DB::raw('COUNT(*) as booked_days'))
            ->groupBy('car_id')
            ->pluck('booked_days', 'car_id');

        $utilization = $cars->map(function (Car $car) use ($reservedCounts, $windowDays): array {
            $bookedDays = (int) ($reservedCounts[$car->id] ?? 0);
            $pct = $windowDays > 0 ? round(($bookedDays / $windowDays) * 100, 1) : 0.0;

            return [
                'car_id' => $car->id,
                'car_name' => $car->name,
                'booked_days' => $bookedDays,
                'window_days' => $windowDays,
                'utilization_percent' => $pct,
            ];
        })->values()->all();

        return [
            'period' => [
                'from' => $from,
                'to' => $to,
                'days' => $windowDays,
            ],
            'total_bookings' => (clone $baseQuery)->count(),
            'confirmed_booking_value' => number_format((float) $confirmedBookingValue, 2, '.', ''),
            'currency' => $this->settings->currency(),
            'note' => 'Confirmed booking value reflects quoted totals on confirmed/completed bookings; collected payment amounts are not tracked in base scope.',
            'status_breakdown' => $statusBreakdown,
            'utilization' => $utilization,
        ];
    }

    public function buildBookingsCsv(array $filters): string
    {
        $query = Booking::query()
            ->with(['car:id,name', 'occasion:id,name'])
            ->when($filters['status'] ?? null, fn (Builder $q, $s) => $q->where('status', $s))
            ->when($filters['car_id'] ?? null, fn (Builder $q, $id) => $q->where('car_id', $id))
            ->when($filters['from'] ?? null, fn (Builder $q, $from) => $q->where('end_date', '>=', $from))
            ->when($filters['to'] ?? null, fn (Builder $q, $to) => $q->where('start_date', '<=', $to))
            ->when($filters['q'] ?? null, function (Builder $q, $search): void {
                $q->where(function (Builder $sub) use ($search): void {
                    $sub->where('reference', 'like', "%{$search}%")
                        ->orWhere('customer_name', 'like', "%{$search}%")
                        ->orWhere('email', 'like', "%{$search}%")
                        ->orWhere('phone', 'like', "%{$search}%");
                });
            })
            ->orderByDesc('id');

        $handle = fopen('php://temp', 'r+');
        fputcsv($handle, [
            'Reference',
            'Status',
            'Vehicle',
            'Occasion',
            'Customer Name',
            'Email',
            'Phone',
            'Start Date',
            'End Date',
            'Rental Days',
            'Daily Rate',
            'Total',
            'Currency',
            'Pickup Address',
            'Created At (UTC)',
        ]);

        foreach ($query->cursor() as $booking) {
            fputcsv($handle, [
                CsvSanitizer::sanitizeCell($booking->reference),
                CsvSanitizer::sanitizeCell($booking->status->value),
                CsvSanitizer::sanitizeCell($booking->car?->name ?? ''),
                CsvSanitizer::sanitizeCell($booking->occasion?->name ?? ''),
                CsvSanitizer::sanitizeCell($booking->customer_name),
                CsvSanitizer::sanitizeCell($booking->email),
                CsvSanitizer::sanitizeCell($booking->phone),
                CsvSanitizer::sanitizeCell($booking->start_date?->format('Y-m-d')),
                CsvSanitizer::sanitizeCell($booking->end_date?->format('Y-m-d')),
                $booking->rental_days,
                $booking->daily_rate_snapshot,
                $booking->total,
                CsvSanitizer::sanitizeCell($booking->currency),
                CsvSanitizer::sanitizeCell($booking->pickup_address),
                $booking->created_at?->toIso8601String(),
            ]);
        }

        rewind($handle);
        $csv = stream_get_contents($handle) ?: '';
        fclose($handle);

        return $csv;
    }
}
