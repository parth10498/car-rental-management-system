<?php

namespace App\Services;

use App\Enums\BookingStatus;
use App\Enums\CarStatus;
use App\Exceptions\DomainConflictException;
use App\Jobs\SendBookingNotificationJob;
use App\Jobs\SendWhatsAppLeadWebhookJob;
use App\Models\AvailabilityBlock;
use App\Models\Booking;
use App\Models\BookingStatusHistory;
use App\Models\Car;
use App\Models\CarReservedDate;
use App\Models\Coupon;
use App\Models\Occasion;
use App\Models\TimeSlot;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Database\QueryException;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class BookingService
{
    public function __construct(
        private readonly AvailabilityService $availability,
        private readonly PricingService $pricing,
        private readonly SettingsService $settings,
        private readonly AuditLogService $auditLog,
        private readonly DocumentStorageService $documents,
    ) {}

    /**
     * @param  array{aadhaar_document?: UploadedFile|null, driving_license_document?: UploadedFile|null}  $files
     * @return array{booking: Booking, replayed: bool}
     */
    public function submitGuestBooking(array $data, string $idempotencyKey, array $files = []): array
    {
        $canonicalPayload = [
            'car_id' => (int) $data['car_id'],
            'occasion_id' => isset($data['occasion_id']) ? (int) $data['occasion_id'] : null,
            'time_slot_id' => isset($data['time_slot_id']) ? (int) $data['time_slot_id'] : null,
            'start_date' => (string) $data['start_date'],
            'end_date' => (string) $data['end_date'],
            'pickup_time' => isset($data['pickup_time']) && $data['pickup_time'] !== '' ? (string) $data['pickup_time'] : null,
            'coupon_code' => isset($data['coupon_code']) && $data['coupon_code'] !== '' ? strtoupper(trim((string) $data['coupon_code'])) : null,
            'customer_name' => (string) $data['customer_name'],
            'email' => strtolower((string) $data['email']),
            'phone' => (string) $data['phone'],
            'pickup_address' => (string) $data['pickup_address'],
            'pickup_map_url' => isset($data['pickup_map_url']) ? (string) $data['pickup_map_url'] : null,
            'dropoff_address' => isset($data['dropoff_address']) ? (string) $data['dropoff_address'] : null,
            'notes' => isset($data['notes']) ? (string) $data['notes'] : null,
        ];

        $requestHash = hash('sha256', json_encode($canonicalPayload, JSON_THROW_ON_ERROR));

        $existing = Booking::query()->with(['car', 'occasion'])->where('idempotency_key', $idempotencyKey)->first();
        if ($existing) {
            return $this->resolveIdempotentMatch($existing, $requestHash);
        }

        $car = Car::query()->whereKey($canonicalPayload['car_id'])->first();
        if (! $car || $car->status !== CarStatus::Published || $car->archived_at !== null) {
            throw ValidationException::withMessages([
                'car_id' => ['The selected vehicle is not available for booking.'],
            ]);
        }

        if ($canonicalPayload['occasion_id'] !== null) {
            $occasion = Occasion::query()->active()->whereKey($canonicalPayload['occasion_id'])->first();
            $isAssociated = $occasion && $car->occasions()->where('occasions.id', $occasion->id)->exists();
            if (! $occasion || ! $isAssociated) {
                throw ValidationException::withMessages([
                    'occasion_id' => ['The selected occasion is not active or supported for this vehicle.'],
                ]);
            }
        }

        if ($canonicalPayload['time_slot_id'] !== null) {
            $slot = TimeSlot::query()->active()->whereKey($canonicalPayload['time_slot_id'])->first();
            $slotAttached = $slot && $car->carTimeSlots()->where('time_slot_id', $slot->id)->exists();
            if (! $slot || ! $slotAttached) {
                throw ValidationException::withMessages([
                    'time_slot_id' => ['The selected time slot is not active or supported for this vehicle.'],
                ]);
            }
        }

        $quote = $this->pricing->calculateQuote(
            $car,
            $canonicalPayload['start_date'],
            $canonicalPayload['end_date'],
            $canonicalPayload['occasion_id'],
            '0.00',
            '0.00',
            $canonicalPayload['time_slot_id'],
            $canonicalPayload['pickup_time'],
            $canonicalPayload['coupon_code']
        );

        if ($canonicalPayload['coupon_code'] !== null && ! empty($quote['coupon_error'])) {
            throw ValidationException::withMessages([
                'coupon_code' => [$quote['coupon_error']],
            ]);
        }

        // Informational availability check so guests don't submit onto already confirmed/blocked windows.
        $this->availability->assertWindowAvailable(
            $car->id,
            $quote['start_date'],
            $quote['end_date'],
            $quote['start_at_utc'],
            $quote['end_at_utc']
        );

        if (isset($data['accepted_total']) && $data['accepted_total'] !== null && $data['accepted_total'] !== '') {
            $accepted = bcadd((string) $data['accepted_total'], '0.00', 2);
            if (bccomp($accepted, $quote['total'], 2) !== 0) {
                throw new DomainConflictException(
                    'The quoted price has changed. Please review and accept the updated total.',
                    'QUOTE_CHANGED',
                    [],
                    ['quote' => $quote],
                    409
                );
            }
        }

        $storedPaths = [];
        if (! empty($files['aadhaar_document'])) {
            $storedPaths['aadhaar_document_path'] = $this->documents->storePrivateDocument(
                $files['aadhaar_document'],
                'documents/bookings/aadhaar',
                'aadhaar_document'
            );
        }
        if (! empty($files['driving_license_document'])) {
            $storedPaths['driving_license_document_path'] = $this->documents->storePrivateDocument(
                $files['driving_license_document'],
                'documents/bookings/licenses',
                'driving_license_document'
            );
        }

        try {
            $booking = DB::transaction(function () use ($canonicalPayload, $quote, $idempotencyKey, $requestHash, $storedPaths): Booking {
                $rechecked = Booking::query()->where('idempotency_key', $idempotencyKey)->first();
                if ($rechecked) {
                    return $rechecked;
                }

                $booking = Booking::query()->create([
                    'reference' => $this->generateUniqueReference(),
                    'car_id' => $canonicalPayload['car_id'],
                    'occasion_id' => $canonicalPayload['occasion_id'],
                    'time_slot_id' => $canonicalPayload['time_slot_id'],
                    'coupon_id' => $quote['coupon_id'],
                    'coupon_code_snapshot' => $quote['coupon_code'],
                    'slot_name_snapshot' => $quote['time_slot_name'],
                    'slot_hours_snapshot' => $quote['time_slot_hours'],
                    'customer_name' => $canonicalPayload['customer_name'],
                    'email' => $canonicalPayload['email'],
                    'phone' => $canonicalPayload['phone'],
                    'start_date' => $quote['start_date'],
                    'end_date' => $quote['end_date'],
                    'pickup_time' => $quote['pickup_time'],
                    'end_time' => $quote['end_time'],
                    'start_at' => $quote['start_at_utc'],
                    'end_at' => $quote['end_at_utc'],
                    'pickup_address' => $canonicalPayload['pickup_address'],
                    'pickup_map_url' => $canonicalPayload['pickup_map_url'],
                    'aadhaar_document_path' => $storedPaths['aadhaar_document_path'] ?? null,
                    'driving_license_document_path' => $storedPaths['driving_license_document_path'] ?? null,
                    'dropoff_address' => $canonicalPayload['dropoff_address'],
                    'notes' => $canonicalPayload['notes'],
                    'status' => BookingStatus::Pending,
                    'daily_rate_snapshot' => $quote['daily_rate'],
                    'rental_days' => $quote['rental_days'],
                    'subtotal' => $quote['subtotal'],
                    'gst_percent_snapshot' => $quote['gst_percent'],
                    'gst_amount' => $quote['gst_amount'],
                    'fees' => $quote['fees'],
                    'discount' => $quote['discount'],
                    'total' => $quote['total'],
                    'currency' => $quote['currency'],
                    'confirmed_at' => null,
                    'idempotency_key' => $idempotencyKey,
                    'request_hash' => $requestHash,
                ]);

                if ($quote['coupon_id'] !== null) {
                    Coupon::query()->whereKey($quote['coupon_id'])->increment('used_count');
                }

                BookingStatusHistory::query()->create([
                    'booking_id' => $booking->id,
                    'from_status' => null,
                    'to_status' => BookingStatus::Pending,
                    'changed_by' => null,
                    'reason' => 'Guest booking request submitted',
                    'created_at' => now('UTC'),
                ]);

                $this->auditLog->record(null, 'booking.submitted', 'booking', $booking->id, [
                    'reference' => $booking->reference,
                    'car_id' => $booking->car_id,
                    'start_date' => $quote['start_date'],
                    'end_date' => $quote['end_date'],
                ]);

                DB::afterCommit(function () use ($booking): void {
                    $this->dispatchNotificationSafely($booking->id, 'submitted');
                    $this->dispatchNotificationSafely($booking->id, 'admin_new');
                    $this->dispatchWhatsAppLeadSafely($booking->id);
                });

                return $booking;
            }, (int) config('booking.deadlock_retry_attempts', 3));

            if ($booking->request_hash !== $requestHash) {
                $this->documents->deleteIfExists($storedPaths['aadhaar_document_path'] ?? null);
                $this->documents->deleteIfExists($storedPaths['driving_license_document_path'] ?? null);
                throw new DomainConflictException(
                    'Idempotency key was already used with different booking details.',
                    'IDEMPOTENCY_CONFLICT',
                    [],
                    null,
                    409
                );
            }

            if (! $booking->wasRecentlyCreated) {
                $this->documents->deleteIfExists($storedPaths['aadhaar_document_path'] ?? null);
                $this->documents->deleteIfExists($storedPaths['driving_license_document_path'] ?? null);
            }

            return [
                'booking' => $booking->load(['car.driver', 'occasion']),
                'replayed' => ! $booking->wasRecentlyCreated,
            ];
        } catch (QueryException $e) {
            $this->documents->deleteIfExists($storedPaths['aadhaar_document_path'] ?? null);
            $this->documents->deleteIfExists($storedPaths['driving_license_document_path'] ?? null);
            if ($this->isUniqueConstraintViolation($e)) {
                $raced = Booking::query()->with(['car.driver', 'occasion'])->where('idempotency_key', $idempotencyKey)->first();
                if ($raced) {
                    return $this->resolveIdempotentMatch($raced, $requestHash);
                }
            }
            throw $e;
        } catch (\Throwable $e) {
            $this->documents->deleteIfExists($storedPaths['aadhaar_document_path'] ?? null);
            $this->documents->deleteIfExists($storedPaths['driving_license_document_path'] ?? null);
            throw $e;
        }
    }

    public function confirm(Booking $booking, User $actor, ?string $reason = null): Booking
    {
        try {
            return DB::transaction(function () use ($booking, $actor, $reason): Booking {
                $car = Car::query()->whereKey($booking->car_id)->lockForUpdate()->firstOrFail();
                $lockedBooking = Booking::query()->whereKey($booking->id)->lockForUpdate()->firstOrFail();

                if (! $lockedBooking->status->canTransitionTo(BookingStatus::Confirmed)) {
                    throw new DomainConflictException(
                        "Cannot confirm a booking in [{$lockedBooking->status->value}] status.",
                        'INVALID_STATUS_TRANSITION',
                        [],
                        null,
                        409
                    );
                }

                if ($car->status === CarStatus::Archived || $car->archived_at !== null) {
                    throw new DomainConflictException(
                        'Cannot confirm a booking for an archived vehicle.',
                        'CAR_ARCHIVED',
                        [],
                        null,
                        409
                    );
                }

                $start = $lockedBooking->start_date->format('Y-m-d');
                $end = $lockedBooking->end_date->format('Y-m-d');

                $window = $this->availability->resolveTimeWindow(
                    $start,
                    $end,
                    $lockedBooking->slot_hours_snapshot,
                    $lockedBooking->pickup_time
                );

                $startAtUtc = $lockedBooking->start_at
                    ? CarbonImmutable::instance($lockedBooking->start_at)->utc()
                    : $window['start_at_utc'];
                $endAtUtc = $lockedBooking->end_at
                    ? CarbonImmutable::instance($lockedBooking->end_at)->utc()
                    : $window['end_at_utc'];

                $this->availability->assertWindowAvailable($car->id, $start, $end, $startAtUtc, $endAtUtc);

                $now = now('UTC');
                $reserveFullDays = $lockedBooking->time_slot_id === null
                    || (($lockedBooking->slot_hours_snapshot ?? 24) >= 24 && $lockedBooking->pickup_time === null);
                if ($reserveFullDays) {
                    $dates = $this->availability->enumerateDates($start, $end);
                    $rows = array_map(fn (string $date) => [
                        'car_id' => $car->id,
                        'reserved_date' => $date,
                        'booking_id' => $lockedBooking->id,
                        'block_id' => null,
                        'created_at' => $now,
                    ], $dates);

                    CarReservedDate::query()->insert($rows);
                }

                $fromStatus = $lockedBooking->status;
                $lockedBooking->update([
                    'status' => BookingStatus::Confirmed,
                    'confirmed_at' => $now,
                    'pickup_time' => $lockedBooking->pickup_time ?? $window['pickup_time'],
                    'end_time' => $lockedBooking->end_time ?? $window['end_time'],
                    'start_at' => $lockedBooking->start_at ?? $startAtUtc,
                    'end_at' => $lockedBooking->end_at ?? $endAtUtc,
                ]);

                BookingStatusHistory::query()->create([
                    'booking_id' => $lockedBooking->id,
                    'from_status' => $fromStatus,
                    'to_status' => BookingStatus::Confirmed,
                    'changed_by' => $actor->id,
                    'reason' => $reason ?: 'Confirmed by administrator',
                    'created_at' => $now,
                ]);

                $this->auditLog->record($actor->id, 'booking.confirmed', 'booking', $lockedBooking->id, [
                    'reference' => $lockedBooking->reference,
                    'car_id' => $car->id,
                ]);

                DB::afterCommit(fn () => $this->dispatchNotificationSafely($lockedBooking->id, 'confirmed', $reason));

                return $lockedBooking->fresh(['car', 'occasion', 'histories.changedBy']);
            }, (int) config('booking.deadlock_retry_attempts', 3));
        } catch (QueryException $e) {
            if ($this->isUniqueConstraintViolation($e)) {
                throw new DomainConflictException(
                    'Car is already reserved on one or more requested dates.',
                    'DATE_CONFLICT',
                    [],
                    null,
                    409
                );
            }
            throw $e;
        }
    }

    public function reject(Booking $booking, User $actor, string $reason): Booking
    {
        return DB::transaction(function () use ($booking, $actor, $reason): Booking {
            Car::query()->whereKey($booking->car_id)->lockForUpdate()->firstOrFail();
            $lockedBooking = Booking::query()->whereKey($booking->id)->lockForUpdate()->firstOrFail();

            if (! $lockedBooking->status->canTransitionTo(BookingStatus::Rejected)) {
                throw new DomainConflictException(
                    "Cannot reject a booking in [{$lockedBooking->status->value}] status.",
                    'INVALID_STATUS_TRANSITION',
                    [],
                    null,
                    409
                );
            }

            $fromStatus = $lockedBooking->status;
            $now = now('UTC');

            $lockedBooking->update([
                'status' => BookingStatus::Rejected,
            ]);

            BookingStatusHistory::query()->create([
                'booking_id' => $lockedBooking->id,
                'from_status' => $fromStatus,
                'to_status' => BookingStatus::Rejected,
                'changed_by' => $actor->id,
                'reason' => $reason,
                'created_at' => $now,
            ]);

            $this->auditLog->record($actor->id, 'booking.rejected', 'booking', $lockedBooking->id, [
                'reference' => $lockedBooking->reference,
            ]);

            DB::afterCommit(fn () => $this->dispatchNotificationSafely($lockedBooking->id, 'rejected', $reason));

            return $lockedBooking->fresh(['car', 'occasion', 'histories.changedBy']);
        }, (int) config('booking.deadlock_retry_attempts', 3));
    }

    public function cancel(Booking $booking, User $actor, string $reason): Booking
    {
        return DB::transaction(function () use ($booking, $actor, $reason): Booking {
            Car::query()->whereKey($booking->car_id)->lockForUpdate()->firstOrFail();
            $lockedBooking = Booking::query()->whereKey($booking->id)->lockForUpdate()->firstOrFail();

            if (! $lockedBooking->status->canTransitionTo(BookingStatus::Cancelled)) {
                throw new DomainConflictException(
                    "Cannot cancel a booking in [{$lockedBooking->status->value}] status.",
                    'INVALID_STATUS_TRANSITION',
                    [],
                    null,
                    409
                );
            }

            $fromStatus = $lockedBooking->status;
            $now = now('UTC');

            // Atomically release any reserved dates held by this booking.
            CarReservedDate::query()->where('booking_id', $lockedBooking->id)->delete();

            $lockedBooking->update([
                'status' => BookingStatus::Cancelled,
            ]);

            BookingStatusHistory::query()->create([
                'booking_id' => $lockedBooking->id,
                'from_status' => $fromStatus,
                'to_status' => BookingStatus::Cancelled,
                'changed_by' => $actor->id,
                'reason' => $reason,
                'created_at' => $now,
            ]);

            $this->auditLog->record($actor->id, 'booking.cancelled', 'booking', $lockedBooking->id, [
                'reference' => $lockedBooking->reference,
                'from_status' => $fromStatus->value,
            ]);

            DB::afterCommit(fn () => $this->dispatchNotificationSafely($lockedBooking->id, 'cancelled', $reason));

            return $lockedBooking->fresh(['car', 'occasion', 'histories.changedBy']);
        }, (int) config('booking.deadlock_retry_attempts', 3));
    }

    public function complete(Booking $booking, User $actor, ?string $reason = null): Booking
    {
        return DB::transaction(function () use ($booking, $actor, $reason): Booking {
            Car::query()->whereKey($booking->car_id)->lockForUpdate()->firstOrFail();
            $lockedBooking = Booking::query()->whereKey($booking->id)->lockForUpdate()->firstOrFail();

            if (! $lockedBooking->status->canTransitionTo(BookingStatus::Completed)) {
                throw new DomainConflictException(
                    "Cannot complete a booking in [{$lockedBooking->status->value}] status.",
                    'INVALID_STATUS_TRANSITION',
                    [],
                    null,
                    409
                );
            }

            if (config('booking.completion_requires_end_date_reached', true)) {
                $tz = $this->settings->timezone();
                $today = CarbonImmutable::now($tz)->startOfDay();
                $endDate = CarbonImmutable::createFromFormat('Y-m-d', $lockedBooking->end_date->format('Y-m-d'), $tz)->startOfDay();

                if ($endDate->gt($today)) {
                    throw new DomainConflictException(
                        'A booking can only be marked completed on or after its rental end date.',
                        'COMPLETION_TOO_EARLY',
                        [],
                        null,
                        409
                    );
                }
            }

            $fromStatus = $lockedBooking->status;
            $now = now('UTC');

            $lockedBooking->update([
                'status' => BookingStatus::Completed,
            ]);

            BookingStatusHistory::query()->create([
                'booking_id' => $lockedBooking->id,
                'from_status' => $fromStatus,
                'to_status' => BookingStatus::Completed,
                'changed_by' => $actor->id,
                'reason' => $reason ?: 'Rental completed',
                'created_at' => $now,
            ]);

            $this->auditLog->record($actor->id, 'booking.completed', 'booking', $lockedBooking->id, [
                'reference' => $lockedBooking->reference,
            ]);

            return $lockedBooking->fresh(['car', 'occasion', 'histories.changedBy']);
        }, (int) config('booking.deadlock_retry_attempts', 3));
    }

    public function createBlock(array $data, User $actor): AvailabilityBlock
    {
        $parsed = $this->availability->parseAndValidateDates(
            $data['start_date'],
            $data['end_date'],
            allowPast: false,
            overrideMaxDays: 90
        );

        try {
            return DB::transaction(function () use ($data, $parsed, $actor): AvailabilityBlock {
                $car = Car::query()->whereKey($data['car_id'])->lockForUpdate()->firstOrFail();
                $start = $parsed['start']->toDateString();
                $end = $parsed['end']->toDateString();

                $this->availability->assertRangeAvailable($car->id, $start, $end);

                $block = AvailabilityBlock::query()->create([
                    'car_id' => $car->id,
                    'start_date' => $start,
                    'end_date' => $end,
                    'reason' => $data['reason'],
                    'created_by' => $actor->id,
                ]);

                $dates = $this->availability->enumerateDates($start, $end);
                $now = now('UTC');
                $rows = array_map(fn (string $date) => [
                    'car_id' => $car->id,
                    'reserved_date' => $date,
                    'booking_id' => null,
                    'block_id' => $block->id,
                    'created_at' => $now,
                ], $dates);

                CarReservedDate::query()->insert($rows);

                $this->auditLog->record($actor->id, 'block.created', 'availability_block', $block->id, [
                    'car_id' => $car->id,
                    'start_date' => $start,
                    'end_date' => $end,
                ]);

                return $block->load(['car', 'creator']);
            }, (int) config('booking.deadlock_retry_attempts', 3));
        } catch (QueryException $e) {
            if ($this->isUniqueConstraintViolation($e)) {
                throw new DomainConflictException(
                    'Block dates overlap an existing confirmed booking or block.',
                    'DATE_CONFLICT',
                    [],
                    null,
                    409
                );
            }
            throw $e;
        }
    }

    public function deleteBlock(AvailabilityBlock $block, User $actor): void
    {
        DB::transaction(function () use ($block, $actor): void {
            Car::query()->whereKey($block->car_id)->lockForUpdate()->firstOrFail();
            $lockedBlock = AvailabilityBlock::query()->whereKey($block->id)->lockForUpdate()->firstOrFail();

            CarReservedDate::query()->where('block_id', $lockedBlock->id)->delete();
            $blockId = $lockedBlock->id;
            $carId = $lockedBlock->car_id;
            $lockedBlock->delete();

            $this->auditLog->record($actor->id, 'block.deleted', 'availability_block', $blockId, [
                'car_id' => $carId,
            ]);
        }, (int) config('booking.deadlock_retry_attempts', 3));
    }

    /**
     * @return array{booking: Booking, replayed: bool}
     */
    private function resolveIdempotentMatch(Booking $existing, string $requestHash): array
    {
        if ($existing->request_hash !== $requestHash) {
            throw new DomainConflictException(
                'Idempotency key was already used with different booking details.',
                'IDEMPOTENCY_CONFLICT',
                [],
                null,
                409
            );
        }

        return [
            'booking' => $existing->load(['car', 'occasion']),
            'replayed' => true,
        ];
    }

    private function generateUniqueReference(): string
    {
        do {
            $ref = 'CB-'.strtoupper(bin2hex(random_bytes(5)));
        } while (Booking::query()->where('reference', $ref)->exists());

        return $ref;
    }

    private function isUniqueConstraintViolation(QueryException $e): bool
    {
        $sqlState = $e->errorInfo[0] ?? $e->getCode();
        $driverCode = $e->errorInfo[1] ?? null;

        return $sqlState === '23000' || $driverCode === 1062;
    }

    private function dispatchNotificationSafely(int $bookingId, string $eventType, ?string $reason = null): void
    {
        try {
            SendBookingNotificationJob::dispatch($bookingId, $eventType, $reason);
        } catch (\Throwable $e) {
            report($e);
        }
    }

    private function dispatchWhatsAppLeadSafely(int $bookingId): void
    {
        try {
            SendWhatsAppLeadWebhookJob::dispatch($bookingId);
        } catch (\Throwable $e) {
            report($e);
        }
    }
}
