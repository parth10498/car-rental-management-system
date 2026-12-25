<?php

namespace App\Services;

use App\Enums\CarStatus;
use App\Exceptions\DomainConflictException;
use App\Models\Car;
use App\Models\CarImage;
use App\Models\CarRate;
use App\Models\CarTimeSlot;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class FleetService
{
    public function __construct(private readonly AuditLogService $auditLog) {}

    public function createCar(array $data, int $actorId): Car
    {
        return DB::transaction(function () use ($data, $actorId): Car {
            $driverRequired = (bool) ($data['driver_required'] ?? false);

            $car = Car::query()->create([
                'category_id' => $data['category_id'],
                'name' => $data['name'],
                'slug' => $data['slug'] ?? $this->uniqueSlug($data['name']),
                'make' => $data['make'],
                'model' => $data['model'],
                'year' => $data['year'] ?? null,
                'seats' => $data['seats'],
                'transmission' => $data['transmission'],
                'fuel_type' => $data['fuel_type'],
                'color' => $data['color'],
                'description' => $data['description'] ?? null,
                'daily_rate' => $data['daily_rate'],
                'status' => $data['status'] ?? CarStatus::Draft->value,
                'is_featured' => (bool) ($data['is_featured'] ?? false),
                'driver_required' => $driverRequired,
                'driver_id' => $driverRequired ? ($data['driver_id'] ?? null) : null,
            ]);

            $this->syncRelations($car, $data);
            $this->auditLog->record($actorId, 'car.created', 'car', $car->id, ['slug' => $car->slug]);

            return $car->load(['category', 'driver', 'images', 'occasions', 'amenities', 'rates.occasion', 'carTimeSlots.timeSlot']);
        });
    }

    public function updateCar(Car $car, array $data, int $actorId): Car
    {
        return DB::transaction(function () use ($car, $data, $actorId): Car {
            $lockedCar = Car::query()->whereKey($car->id)->lockForUpdate()->firstOrFail();

            $payload = array_intersect_key($data, array_flip([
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
            ]));

            if (array_key_exists('driver_required', $payload) && ! $payload['driver_required']) {
                $payload['driver_id'] = null;
            }

            if (($payload['status'] ?? null) === CarStatus::Archived->value && $lockedCar->archived_at === null) {
                $payload['archived_at'] = now('UTC');
            } elseif (isset($payload['status']) && $payload['status'] !== CarStatus::Archived->value) {
                $payload['archived_at'] = null;
            }

            $lockedCar->update($payload);
            $this->syncRelations($lockedCar, $data);

            $this->auditLog->record($actorId, 'car.updated', 'car', $lockedCar->id, ['status' => $lockedCar->status->value]);

            return $lockedCar->fresh(['category', 'driver', 'images', 'occasions', 'amenities', 'rates.occasion', 'carTimeSlots.timeSlot']);
        });
    }

    public function archiveCar(Car $car, int $actorId): Car
    {
        return DB::transaction(function () use ($car, $actorId): Car {
            $lockedCar = Car::query()->whereKey($car->id)->lockForUpdate()->firstOrFail();

            $lockedCar->update([
                'status' => CarStatus::Archived,
                'is_featured' => false,
                'archived_at' => now('UTC'),
            ]);

            $this->auditLog->record($actorId, 'car.archived', 'car', $lockedCar->id);

            return $lockedCar->fresh();
        });
    }

    /**
     * Upload and process one or more validated car images with strict MIME checks and thumbnails.
     *
     * @param  list<UploadedFile>  $files
     * @return list<CarImage>
     */
    public function uploadImages(Car $car, array $files, ?string $altText, bool $markFirstPrimary, int $actorId): array
    {
        $maxCount = (int) config('booking.max_images_per_car', 8);
        $existingCount = $car->images()->count();
        if ($existingCount + count($files) > $maxCount) {
            throw ValidationException::withMessages([
                'images' => ["A car can have at most {$maxCount} images."],
            ]);
        }

        $diskName = config('booking.media_disk', 'public');
        $disk = Storage::disk($diskName);
        $writtenPaths = [];

        try {
            $prepared = [];
            foreach ($files as $idx => $file) {
                $bytes = file_get_contents($file->getRealPath());
                if ($bytes === false) {
                    throw ValidationException::withMessages(['images' => ['Unable to read uploaded image file.']]);
                }

                $info = @getimagesizefromstring($bytes);
                if (! is_array($info) || ! in_array($info['mime'] ?? '', ['image/jpeg', 'image/png', 'image/webp'], true)) {
                    throw ValidationException::withMessages([
                        'images' => ['Only valid JPEG, PNG, and WebP images are permitted.'],
                    ]);
                }

                $mime = $info['mime'];
                $ext = match ($mime) {
                    'image/png' => 'png',
                    'image/webp' => 'webp',
                    default => 'jpg',
                };

                $basename = bin2hex(random_bytes(16));
                $mainPath = "cars/{$car->id}/{$basename}.{$ext}";
                $thumbPath = "cars/{$car->id}/thumbs/{$basename}.jpg";

                $thumbBytes = $this->createThumbnailJpeg($bytes, $mime, 640, 400);

                $disk->put($mainPath, $bytes);
                $writtenPaths[] = $mainPath;
                $disk->put($thumbPath, $thumbBytes);
                $writtenPaths[] = $thumbPath;

                $prepared[] = [
                    'path' => $mainPath,
                    'thumbnail_path' => $thumbPath,
                    'alt_text' => $altText ?: "{$car->name} photo",
                    'is_primary' => ($existingCount === 0 && $idx === 0) || ($markFirstPrimary && $idx === 0),
                ];
            }

            $created = DB::transaction(function () use ($car, $prepared, $actorId): array {
                $hasPrimaryRequest = collect($prepared)->contains('is_primary', true);
                if ($hasPrimaryRequest) {
                    $car->images()->update(['is_primary' => false]);
                }

                $nextOrder = ((int) $car->images()->max('sort_order')) + 1;
                $models = [];
                foreach ($prepared as $item) {
                    $models[] = CarImage::query()->create([
                        'car_id' => $car->id,
                        'path' => $item['path'],
                        'thumbnail_path' => $item['thumbnail_path'],
                        'alt_text' => $item['alt_text'],
                        'sort_order' => $nextOrder++,
                        'is_primary' => $item['is_primary'],
                    ]);
                }

                $this->auditLog->record($actorId, 'car.images_uploaded', 'car', $car->id, [
                    'count' => count($models),
                ]);

                return $models;
            });

            return $created;
        } catch (\Throwable $e) {
            foreach ($writtenPaths as $path) {
                $disk->delete($path);
            }
            throw $e;
        }
    }

    public function updateImage(Car $car, CarImage $image, array $data, int $actorId): CarImage
    {
        if ($image->car_id !== $car->id) {
            throw new DomainConflictException('Image does not belong to the specified car.', 'IMAGE_OWNERSHIP_MISMATCH', [], null, 404);
        }

        return DB::transaction(function () use ($car, $image, $data, $actorId): CarImage {
            if (! empty($data['is_primary'])) {
                $car->images()->where('id', '!=', $image->id)->update(['is_primary' => false]);
            }

            $image->update(array_intersect_key($data, array_flip(['alt_text', 'sort_order', 'is_primary'])));

            $this->auditLog->record($actorId, 'car.image_updated', 'car_image', $image->id, [
                'car_id' => $car->id,
            ]);

            return $image->fresh();
        });
    }

    public function deleteImage(Car $car, CarImage $image, int $actorId): void
    {
        if ($image->car_id !== $car->id) {
            throw new DomainConflictException('Image does not belong to the specified car.', 'IMAGE_OWNERSHIP_MISMATCH', [], null, 404);
        }

        $diskName = config('booking.media_disk', 'public');
        $pathsToDelete = array_values(array_filter([$image->path, $image->thumbnail_path]));

        DB::transaction(function () use ($car, $image, $actorId, $diskName, $pathsToDelete): void {
            $wasPrimary = $image->is_primary;
            $image->delete();

            if ($wasPrimary) {
                $next = $car->images()->orderBy('sort_order')->orderBy('id')->first();
                $next?->update(['is_primary' => true]);
            }

            $this->auditLog->record($actorId, 'car.image_deleted', 'car_image', $image->id, [
                'car_id' => $car->id,
            ]);

            DB::afterCommit(function () use ($diskName, $pathsToDelete): void {
                $disk = Storage::disk($diskName);
                foreach ($pathsToDelete as $path) {
                    $disk->delete($path);
                }
            });
        });
    }

    private function syncRelations(Car $car, array $data): void
    {
        if (array_key_exists('occasion_ids', $data)) {
            $car->occasions()->sync($data['occasion_ids'] ?? []);
        }

        if (array_key_exists('amenity_ids', $data)) {
            $car->amenities()->sync($data['amenity_ids'] ?? []);
        }

        if (array_key_exists('rates', $data) && is_array($data['rates'])) {
            $keepOccasionIds = [];
            foreach ($data['rates'] as $rate) {
                if (! isset($rate['occasion_id'], $rate['daily_rate'])) {
                    continue;
                }
                $occId = (int) $rate['occasion_id'];
                $keepOccasionIds[] = $occId;

                CarRate::query()->updateOrCreate(
                    ['car_id' => $car->id, 'occasion_id' => $occId],
                    ['daily_rate' => $rate['daily_rate']]
                );
            }

            CarRate::query()
                ->where('car_id', $car->id)
                ->whereNotNull('occasion_id')
                ->when($keepOccasionIds !== [], fn ($q) => $q->whereNotIn('occasion_id', $keepOccasionIds))
                ->when($keepOccasionIds === [], fn ($q) => $q)
                ->delete();
        }

        if (array_key_exists('time_slots', $data) && is_array($data['time_slots'])) {
            $keepSlotIds = [];
            foreach ($data['time_slots'] as $slotEntry) {
                if (! isset($slotEntry['time_slot_id'])) {
                    continue;
                }
                $slotId = (int) $slotEntry['time_slot_id'];
                $keepSlotIds[] = $slotId;

                $rateVal = isset($slotEntry['rate']) && $slotEntry['rate'] !== '' && $slotEntry['rate'] !== null
                    ? $slotEntry['rate']
                    : null;

                CarTimeSlot::query()->updateOrCreate(
                    ['car_id' => $car->id, 'time_slot_id' => $slotId],
                    ['rate' => $rateVal]
                );
            }

            CarTimeSlot::query()
                ->where('car_id', $car->id)
                ->when($keepSlotIds !== [], fn ($q) => $q->whereNotIn('time_slot_id', $keepSlotIds))
                ->delete();
        }
    }

    private function uniqueSlug(string $name): string
    {
        $base = Str::slug($name) ?: 'car';
        $slug = $base;
        $counter = 2;

        while (Car::query()->where('slug', $slug)->exists()) {
            $slug = "{$base}-{$counter}";
            $counter++;
        }

        return $slug;
    }

    private function createThumbnailJpeg(string $bytes, string $mime, int $targetW, int $targetH): string
    {
        $src = match ($mime) {
            'image/png' => @imagecreatefromstring($bytes),
            'image/webp' => @imagecreatefromstring($bytes),
            default => @imagecreatefromstring($bytes),
        };

        if (! $src) {
            throw ValidationException::withMessages(['images' => ['Image could not be decoded.']]);
        }

        $origW = imagesx($src);
        $origH = imagesy($src);
        $ratio = min($targetW / max(1, $origW), $targetH / max(1, $origH), 1);
        $newW = max(1, (int) round($origW * $ratio));
        $newH = max(1, (int) round($origH * $ratio));

        $dst = imagecreatetruecolor($newW, $newH);
        $bg = imagecolorallocate($dst, 255, 255, 255);
        imagefill($dst, 0, 0, $bg);
        imagecopyresampled($dst, $src, 0, 0, 0, 0, $newW, $newH, $origW, $origH);

        ob_start();
        imagejpeg($dst, null, 82);
        $output = ob_get_clean();

        imagedestroy($src);
        imagedestroy($dst);

        return $output ?: $bytes;
    }
}
