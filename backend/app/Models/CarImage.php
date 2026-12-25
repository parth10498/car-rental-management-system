<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;

class CarImage extends Model
{
    use HasFactory;

    protected $fillable = [
        'car_id',
        'path',
        'thumbnail_path',
        'alt_text',
        'sort_order',
        'is_primary',
    ];

    protected function casts(): array
    {
        return [
            'sort_order' => 'integer',
            'is_primary' => 'boolean',
        ];
    }

    public function car(): BelongsTo
    {
        return $this->belongsTo(Car::class);
    }

    public function getUrlAttribute(): string
    {
        return $this->resolvePublicUrl($this->path);
    }

    public function getThumbnailUrlAttribute(): string
    {
        return $this->resolvePublicUrl($this->thumbnail_path ?: $this->path);
    }

    private function resolvePublicUrl(string $target): string
    {
        if (str_starts_with($target, 'http://') || str_starts_with($target, 'https://')) {
            return $target;
        }

        $disk = config('booking.media_disk', 'public');
        if ($disk === 'public') {
            return '/storage/'.ltrim($target, '/');
        }

        return Storage::disk($disk)->url($target);
    }
}
