<?php

namespace App\Services;

use App\Models\Car;
use App\Models\CarRate;
use App\Models\CarTimeSlot;
use App\Models\Coupon;
use Carbon\CarbonImmutable;

class PricingService
{
    public function __construct(
        private readonly AvailabilityService $availability,
        private readonly SettingsService $settings,
    ) {}

    public function resolveDailyRate(Car $car, ?int $occasionId = null): string
    {
        if ($occasionId !== null) {
            $override = CarRate::query()
                ->where('car_id', $car->id)
                ->where('occasion_id', $occasionId)
                ->value('daily_rate');

            if ($override !== null) {
                return number_format((float) $override, 2, '.', '');
            }
        }

        return number_format((float) $car->daily_rate, 2, '.', '');
    }

    public static function computeSlotRate(string|float $dailyRate, int $hours, string|float|null $overrideRate = null): string
    {
        if ($overrideRate !== null && $overrideRate !== '') {
            return number_format((float) $overrideRate, 2, '.', '');
        }

        $safeHours = max(1, $hours);
        $raw = ((float) $dailyRate * $safeHours) / 24;

        return number_format(round($raw, 2), 2, '.', '');
    }

    /**
     * Calculate an authoritative decimal-safe quote.
     *
     * @return array{
     *   car_id: int,
     *   occasion_id: int|null,
     *   time_slot_id: int|null,
     *   time_slot_name: string|null,
     *   time_slot_hours: int|null,
     *   start_date: string,
     *   end_date: string,
     *   pickup_time: string|null,
     *   end_time: string|null,
     *   start_at: string,
     *   end_at: string,
     *   rental_days: int,
     *   daily_rate: string,
     *   subtotal: string,
     *   gst_percent: string,
     *   gst_amount: string,
     *   fees: string,
     *   discount: string,
     *   coupon_id: int|null,
     *   coupon_code: string|null,
     *   coupon_name: string|null,
     *   coupon_error: string|null,
     *   discount_type: string|null,
     *   discount_value: string|null,
     *   total: string,
     *   currency: string
     * }
     */
    public function calculateQuote(
        Car $car,
        string $startDate,
        string $endDate,
        ?int $occasionId = null,
        string $fees = '0.00',
        string $discount = '0.00',
        ?int $timeSlotId = null,
        ?string $pickupTime = null,
        ?string $couponCode = null
    ): array {
        $parsed = $this->availability->parseAndValidateDates($startDate, $endDate);
        $days = $parsed['days'];

        $dailyRate = $this->resolveDailyRate($car, $occasionId);
        $slotName = null;
        $slotHours = null;

        if ($timeSlotId !== null) {
            $carSlot = CarTimeSlot::query()
                ->with('timeSlot')
                ->where('car_id', $car->id)
                ->where('time_slot_id', $timeSlotId)
                ->first();

            if ($carSlot?->timeSlot) {
                $slotName = $carSlot->timeSlot->name;
                $slotHours = $carSlot->timeSlot->hours;
                $dailyRate = self::computeSlotRate($dailyRate, $slotHours, $carSlot->rate);
            }
        }

        $window = $this->availability->resolveTimeWindow(
            $parsed['start']->toDateString(),
            $parsed['end']->toDateString(),
            $slotHours,
            $pickupTime
        );

        $billingUnits = $window['billing_units'] ?? $days;
        $effectiveEndDate = $window['effective_end_date'] ?? $parsed['end']->toDateString();

        $subtotal = bcmul($dailyRate, (string) $billingUnits, 2);
        $currency = $this->settings->currency();

        $appliedCouponId = null;
        $appliedCouponCode = null;
        $appliedCouponName = null;
        $appliedDiscountType = null;
        $appliedDiscountValue = null;
        $couponError = null;
        $discountFormatted = bcadd($discount, '0.00', 2);

        $normalizedCode = $couponCode !== null ? strtoupper(trim($couponCode)) : '';
        if ($normalizedCode !== '') {
            $coupon = Coupon::query()->where('code', $normalizedCode)->first();
            if (! $coupon) {
                $couponError = 'Invalid coupon code.';
                $discountFormatted = '0.00';
            } else {
                $today = CarbonImmutable::now($this->settings->timezone())->toDateString();
                $eval = $coupon->evaluateForSubtotal($subtotal, $today, $currency);
                if (! $eval['valid']) {
                    $couponError = $eval['error'];
                    $discountFormatted = '0.00';
                } else {
                    $appliedCouponId = $coupon->id;
                    $appliedCouponCode = $coupon->code;
                    $appliedCouponName = $coupon->name;
                    $appliedDiscountType = $coupon->discount_type;
                    $appliedDiscountValue = (string) $coupon->discount_value;
                    $discountFormatted = $eval['discount'];
                }
            }
        }

        // GST is calculated on the post-discount taxable subtotal
        $taxableAmount = bcsub($subtotal, $discountFormatted, 2);
        if (bccomp($taxableAmount, '0.00', 2) < 0) {
            $taxableAmount = '0.00';
        }

        $gstPercentFloat = $this->settings->gstPercent();
        $gstPercent = number_format($gstPercentFloat, 2, '.', '');
        $gstAmount = number_format(round(((float) $taxableAmount * $gstPercentFloat) / 100, 2), 2, '.', '');

        $feesFormatted = bcadd($fees, '0.00', 2);
        $total = bcadd(bcadd($taxableAmount, $gstAmount, 2), $feesFormatted, 2);

        if (bccomp($total, '0.00', 2) < 0) {
            $total = '0.00';
        }

        return [
            'car_id' => $car->id,
            'occasion_id' => $occasionId,
            'time_slot_id' => $timeSlotId,
            'time_slot_name' => $slotName,
            'time_slot_hours' => $slotHours,
            'start_date' => $parsed['start']->toDateString(),
            'end_date' => $effectiveEndDate,
            'pickup_time' => $window['pickup_time'],
            'end_time' => $window['end_time'],
            'start_at' => $window['start_local']->toIso8601String(),
            'end_at' => $window['end_local']->toIso8601String(),
            'start_at_utc' => $window['start_at_utc'],
            'end_at_utc' => $window['end_at_utc'],
            'rental_days' => $billingUnits,
            'daily_rate' => $dailyRate,
            'subtotal' => $subtotal,
            'gst_percent' => $gstPercent,
            'gst_amount' => $gstAmount,
            'fees' => $feesFormatted,
            'discount' => $discountFormatted,
            'coupon_id' => $appliedCouponId,
            'coupon_code' => $appliedCouponCode,
            'coupon_name' => $appliedCouponName,
            'coupon_error' => $couponError,
            'discount_type' => $appliedDiscountType,
            'discount_value' => $appliedDiscountValue,
            'total' => $total,
            'currency' => $currency,
        ];
    }
}
