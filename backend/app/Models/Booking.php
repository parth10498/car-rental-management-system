<?php

namespace App\Models;

use App\Enums\BookingStatus;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Booking extends Model
{
    use HasFactory;

    protected $fillable = [
        'reference',
        'car_id',
        'occasion_id',
        'time_slot_id',
        'coupon_id',
        'coupon_code_snapshot',
        'slot_name_snapshot',
        'slot_hours_snapshot',
        'customer_name',
        'email',
        'phone',
        'start_date',
        'end_date',
        'pickup_time',
        'end_time',
        'start_at',
        'end_at',
        'pickup_address',
        'pickup_map_url',
        'aadhaar_document_path',
        'driving_license_document_path',
        'dropoff_address',
        'notes',
        'status',
        'daily_rate_snapshot',
        'rental_days',
        'subtotal',
        'gst_percent_snapshot',
        'gst_amount',
        'fees',
        'discount',
        'total',
        'currency',
        'confirmed_at',
        'idempotency_key',
        'request_hash',
    ];

    protected function casts(): array
    {
        return [
            'start_date' => 'date:Y-m-d',
            'end_date' => 'date:Y-m-d',
            'start_at' => 'datetime',
            'end_at' => 'datetime',
            'status' => BookingStatus::class,
            'daily_rate_snapshot' => 'decimal:2',
            'rental_days' => 'integer',
            'slot_hours_snapshot' => 'integer',
            'subtotal' => 'decimal:2',
            'gst_percent_snapshot' => 'decimal:2',
            'gst_amount' => 'decimal:2',
            'fees' => 'decimal:2',
            'discount' => 'decimal:2',
            'total' => 'decimal:2',
            'confirmed_at' => 'datetime',
        ];
    }

    public function car(): BelongsTo
    {
        return $this->belongsTo(Car::class);
    }

    public function occasion(): BelongsTo
    {
        return $this->belongsTo(Occasion::class);
    }

    public function timeSlot(): BelongsTo
    {
        return $this->belongsTo(TimeSlot::class);
    }

    public function coupon(): BelongsTo
    {
        return $this->belongsTo(Coupon::class);
    }

    public function histories(): HasMany
    {
        return $this->hasMany(BookingStatusHistory::class)->orderBy('created_at')->orderBy('id');
    }

    public function reservedDates(): HasMany
    {
        return $this->hasMany(CarReservedDate::class);
    }
}
