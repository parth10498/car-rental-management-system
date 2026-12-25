<?php

namespace Database\Factories;

use App\Models\TimeSlot;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<TimeSlot>
 */
class TimeSlotFactory extends Factory
{
    protected $model = TimeSlot::class;

    public function definition(): array
    {
        $hours = $this->faker->unique()->randomElement([2, 4, 8, 10, 16, 18]);

        return [
            'name' => "{$hours} Hours",
            'hours' => $hours,
            'slug' => "{$hours}-hours",
            'is_active' => true,
            'sort_order' => $hours,
        ];
    }
}
