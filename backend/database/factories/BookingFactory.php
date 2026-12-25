<?php

namespace Database\Factories;

use App\Enums\BookingStatus;
use App\Models\Booking;
use App\Models\Car;
use App\Models\Occasion;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/** @extends Factory<Booking> */
class BookingFactory extends Factory
{
    public function definition(): array
    {
        $start = now('Asia/Kolkata')->addDays(5)->toDateString();
        $end = now('Asia/Kolkata')->addDays(7)->toDateString();
        $dailyRate = '10000.00';
        $days = 3;
        $total = '30000.00';

        return [
            'reference' => 'CB-'.strtoupper(Str::random(8)),
            'car_id' => Car::factory(),
            'occasion_id' => Occasion::factory(),
            'customer_name' => fake()->name(),
            'email' => fake()->safeEmail(),
            'phone' => '+9198'.fake()->numerify('########'),
            'start_date' => $start,
            'end_date' => $end,
            'pickup_address' => fake()->address(),
            'dropoff_address' => fake()->address(),
            'notes' => fake()->sentence(),
            'status' => BookingStatus::Pending,
            'daily_rate_snapshot' => $dailyRate,
            'rental_days' => $days,
            'subtotal' => $total,
            'fees' => '0.00',
            'discount' => '0.00',
            'total' => $total,
            'currency' => 'INR',
            'confirmed_at' => null,
            'idempotency_key' => (string) Str::uuid(),
            'request_hash' => hash('sha256', Str::random(32)),
        ];
    }
}
