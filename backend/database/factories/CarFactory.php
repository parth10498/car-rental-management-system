<?php

namespace Database\Factories;

use App\Enums\CarStatus;
use App\Enums\FuelType;
use App\Enums\TransmissionType;
use App\Models\Car;
use App\Models\Category;
use App\Models\Driver;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/** @extends Factory<Car> */
class CarFactory extends Factory
{
    public function definition(): array
    {
        $make = fake()->randomElement(['Mercedes-Benz', 'BMW', 'Audi', 'Rolls-Royce', 'Jaguar', 'Range Rover']);
        $model = fake()->randomElement(['S-Class', '7 Series', 'A8 L', 'Ghost', 'XJ L', 'Autobiography']);
        $name = "{$make} {$model}";

        return [
            'category_id' => Category::factory(),
            'name' => $name,
            'slug' => Str::slug($name).'-'.Str::lower(Str::random(5)),
            'make' => $make,
            'model' => $model,
            'year' => fake()->numberBetween(2020, 2026),
            'seats' => fake()->randomElement([4, 5, 7]),
            'transmission' => TransmissionType::Automatic,
            'fuel_type' => fake()->randomElement([FuelType::Petrol, FuelType::Diesel, FuelType::Hybrid]),
            'color' => fake()->randomElement(['Obsidian Black', 'Pearl White', 'Champagne Gold', 'Royal Blue']),
            'description' => fake()->paragraph(),
            'daily_rate' => fake()->randomElement(['8500.00', '12000.00', '18000.00', '25000.00']),
            'status' => CarStatus::Published,
            'is_featured' => false,
            'driver_required' => false,
            'driver_id' => null,
            'archived_at' => null,
        ];
    }

    public function withDriver(?Driver $driver = null): static
    {
        return $this->state(fn () => [
            'driver_required' => true,
            'driver_id' => $driver?->id ?? Driver::factory(),
        ]);
    }

    public function draft(): static
    {
        return $this->state(fn () => ['status' => CarStatus::Draft]);
    }

    public function archived(): static
    {
        return $this->state(fn () => [
            'status' => CarStatus::Archived,
            'archived_at' => now(),
        ]);
    }

    public function featured(): static
    {
        return $this->state(fn () => ['is_featured' => true]);
    }
}
