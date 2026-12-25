<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CarReservedDate extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'car_id',
        'reserved_date',
        'booking_id',
        'block_id',
        'created_at',
    ];

    protected function casts(): array
    {
        return [
            'reserved_date' => 'date:Y-m-d',
            'created_at' => 'datetime',
        ];
    }

    public function car(): BelongsTo
    {
        return $this->belongsTo(Car::class);
    }

    public function booking(): BelongsTo
    {
        return $this->belongsTo(Booking::class);
    }

    public function block(): BelongsTo
    {
        return $this->belongsTo(AvailabilityBlock::class, 'block_id');
    }
}
