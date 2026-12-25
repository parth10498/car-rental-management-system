<?php

namespace App\Models;

use App\Enums\CarStatus;
use App\Enums\FuelType;
use App\Enums\TransmissionType;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Car extends Model
{
    use HasFactory;

    protected $fillable = [
        'category_id',
        'name',
        'slug',
        'make',
        'model',
        'year',
        'seats',
        'transmission',
        'fuel_type',
        'color',
        'description',
        'daily_rate',
        'status',
        'is_featured',
        'driver_required',
        'driver_id',
        'archived_at',
    ];

    protected function casts(): array
    {
        return [
            'year' => 'integer',
            'seats' => 'integer',
            'daily_rate' => 'decimal:2',
            'status' => CarStatus::class,
            'transmission' => TransmissionType::class,
            'fuel_type' => FuelType::class,
            'is_featured' => 'boolean',
            'driver_required' => 'boolean',
            'archived_at' => 'datetime',
        ];
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function driver(): BelongsTo
    {
        return $this->belongsTo(Driver::class);
    }

    public function images(): HasMany
    {
        return $this->hasMany(CarImage::class)->orderByDesc('is_primary')->orderBy('sort_order')->orderBy('id');
    }

    public function occasions(): BelongsToMany
    {
        return $this->belongsToMany(Occasion::class, 'car_occasion');
    }

    public function amenities(): BelongsToMany
    {
        return $this->belongsToMany(Amenity::class, 'amenity_car');
    }

    public function rates(): HasMany
    {
        return $this->hasMany(CarRate::class);
    }

    public function carTimeSlots(): HasMany
    {
        return $this->hasMany(CarTimeSlot::class);
    }

    public function timeSlots(): BelongsToMany
    {
        return $this->belongsToMany(TimeSlot::class, 'car_time_slots')
            ->withPivot('rate')
            ->withTimestamps();
    }

    public function bookings(): HasMany
    {
        return $this->hasMany(Booking::class);
    }

    public function availabilityBlocks(): HasMany
    {
        return $this->hasMany(AvailabilityBlock::class);
    }

    public function reservedDates(): HasMany
    {
        return $this->hasMany(CarReservedDate::class);
    }

    public function scopePublished(Builder $query): Builder
    {
        return $query->where('status', CarStatus::Published->value)->whereNull('archived_at');
    }

    public function scopeNotArchived(Builder $query): Builder
    {
        return $query->where('status', '!=', CarStatus::Archived->value)->whereNull('archived_at');
    }

    public function scopeFeatured(Builder $query): Builder
    {
        return $query->where('is_featured', true);
    }
}
