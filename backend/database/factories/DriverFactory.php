<?php

namespace Database\Factories;

use App\Models\Driver;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Driver> */
class DriverFactory extends Factory
{
    public function definition(): array
    {
        return [
            'name' => fake()->name(),
            'phone' => '+9198'.fake()->numerify('########'),
            'license_number' => 'GJ05-'.fake()->numerify('20########'),
            'experience_years' => fake()->numberBetween(3, 18),
            'languages' => 'English, Hindi, Gujarati',
            'notes' => null,
            'is_active' => true,
        ];
    }
}
