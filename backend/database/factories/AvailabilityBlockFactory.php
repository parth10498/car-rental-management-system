<?php

namespace Database\Factories;

use App\Models\AvailabilityBlock;
use App\Models\Car;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<AvailabilityBlock> */
class AvailabilityBlockFactory extends Factory
{
    public function definition(): array
    {
        return [
            'car_id' => Car::factory(),
            'start_date' => now('Asia/Kolkata')->addDays(10)->toDateString(),
            'end_date' => now('Asia/Kolkata')->addDays(11)->toDateString(),
            'reason' => 'Scheduled maintenance',
            'created_by' => null,
        ];
    }
}
