<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Coupon extends Model
{
    use HasFactory;

    protected $fillable = [
        'code',
        'name',
        'description',
        'discount_type',
        'discount_value',
        'min_subtotal',
        'max_discount',
        'usage_limit',
        'used_count',
        'starts_at',
        'expires_at',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'discount_value' => 'decimal:2',
            'min_subtotal' => 'decimal:2',
            'max_discount' => 'decimal:2',
            'usage_limit' => 'integer',
            'used_count' => 'integer',
            'starts_at' => 'date:Y-m-d',
            'expires_at' => 'date:Y-m-d',
            'is_active' => 'boolean',
        ];
    }

    public function bookings(): HasMany
    {
        return $this->hasMany(Booking::class);
    }

    public function scopeActive(Builder $query): Builder
    {
        return $query->where('is_active', true);
    }

    public function scopeCurrentlyValid(Builder $query, string $todayYmd): Builder
    {
        return $query
            ->where('is_active', true)
            ->where(function (Builder $q) use ($todayYmd): void {
                $q->whereNull('starts_at')->orWhere('starts_at', '<=', $todayYmd);
            })
            ->where(function (Builder $q) use ($todayYmd): void {
                $q->whereNull('expires_at')->orWhere('expires_at', '>=', $todayYmd);
            })
            ->where(function (Builder $q): void {
                $q->whereNull('usage_limit')->orWhereColumn('used_count', '<', 'usage_limit');
            });
    }

    /**
     * Evaluate coupon eligibility against a booking subtotal and business date.
     *
     * @return array{valid: bool, discount: string, error: string|null}
     */
    public function evaluateForSubtotal(string $subtotal, string $todayYmd, string $currency = 'INR'): array
    {
        if (! $this->is_active) {
            return ['valid' => false, 'discount' => '0.00', 'error' => 'This coupon is currently inactive.'];
        }

        if ($this->starts_at !== null && $todayYmd < $this->starts_at->format('Y-m-d')) {
            return ['valid' => false, 'discount' => '0.00', 'error' => "This coupon starts on {$this->starts_at->format('Y-m-d')}."];
        }

        if ($this->expires_at !== null && $todayYmd > $this->expires_at->format('Y-m-d')) {
            return ['valid' => false, 'discount' => '0.00', 'error' => 'This coupon has expired.'];
        }

        if ($this->usage_limit !== null && $this->used_count >= $this->usage_limit) {
            return ['valid' => false, 'discount' => '0.00', 'error' => 'This coupon has reached its usage limit.'];
        }

        $subtotalFloat = (float) $subtotal;
        $minSubtotalFloat = (float) $this->min_subtotal;
        if ($minSubtotalFloat > 0 && $subtotalFloat < $minSubtotalFloat) {
            return [
                'valid' => false,
                'discount' => '0.00',
                'error' => sprintf('Minimum booking subtotal of %s %s is required.', $currency, number_format($minSubtotalFloat, 2)),
            ];
        }

        if ($this->discount_type === 'percent') {
            $raw = round(($subtotalFloat * (float) $this->discount_value) / 100, 2);
            if ($this->max_discount !== null && (float) $this->max_discount > 0) {
                $raw = min($raw, (float) $this->max_discount);
            }
        } else {
            $raw = (float) $this->discount_value;
        }

        $capped = max(0.0, min($raw, $subtotalFloat));

        return [
            'valid' => true,
            'discount' => number_format($capped, 2, '.', ''),
            'error' => null,
        ];
    }
}
