<?php

namespace Database\Factories;

use App\Models\Coupon;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/** @extends Factory<Coupon> */
class CouponFactory extends Factory
{
    public function definition(): array
    {
        return [
            'code' => 'SAVE'.strtoupper(Str::random(5)),
            'name' => fake()->words(2, true).' Offer',
            'description' => fake()->sentence(),
            'discount_type' => 'percent',
            'discount_value' => '10.00',
            'min_subtotal' => '0.00',
            'max_discount' => null,
            'usage_limit' => null,
            'used_count' => 0,
            'starts_at' => null,
            'expires_at' => null,
            'is_active' => true,
        ];
    }
}
