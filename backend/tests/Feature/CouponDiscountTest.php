<?php

namespace Tests\Feature;

use App\Models\Car;
use App\Models\Category;
use App\Models\Coupon;
use App\Models\Occasion;
use App\Models\User;
use Carbon\CarbonImmutable;
use Database\Seeders\RolesAndPermissionsSeeder;
use Database\Seeders\SettingsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Tests\TestCase;

class CouponDiscountTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([RolesAndPermissionsSeeder::class, SettingsSeeder::class]);
    }

    public function test_admin_can_manage_coupons_crud_and_guests_are_blocked(): void
    {
        $this->getJson('/api/v1/admin/coupons')->assertStatus(401);

        $admin = User::factory()->create();
        $admin->assignRole('admin');
        $this->actingAs($admin, 'web');

        $createRes = $this->postJson('/api/v1/admin/coupons', [
            'code' => 'wedding20',
            'name' => 'Wedding Season Offer',
            'discount_type' => 'percent',
            'discount_value' => 20,
            'min_subtotal' => 5000,
            'max_discount' => 3000,
            'usage_limit' => 5,
            'is_active' => true,
        ])->assertStatus(201)
            ->assertJsonPath('data.code', 'WEDDING20')
            ->assertJsonPath('data.discount_type', 'percent');

        $couponId = $createRes->json('data.id');

        $this->getJson('/api/v1/admin/coupons')
            ->assertOk()
            ->assertJsonPath('data.0.code', 'WEDDING20');

        $this->patchJson("/api/v1/admin/coupons/{$couponId}", [
            'is_active' => false,
        ])->assertOk()->assertJsonPath('data.is_active', false);

        $this->deleteJson("/api/v1/admin/coupons/{$couponId}")->assertOk();
        $this->assertDatabaseMissing('coupons', ['id' => $couponId]);
    }

    public function test_quote_and_booking_apply_percent_cap_and_post_discount_gst_and_usage_limit(): void
    {
        Mail::fake();

        $admin = User::factory()->create();
        $admin->assignRole('admin');
        $this->actingAs($admin, 'web');
        $this->patchJson('/api/v1/admin/settings', ['gst_percent' => 18])->assertOk();

        $coupon = Coupon::query()->create([
            'code' => 'ROYAL20',
            'name' => 'Royal 20% Off',
            'discount_type' => 'percent',
            'discount_value' => 20,
            'min_subtotal' => 10000,
            'max_discount' => 3000,
            'usage_limit' => 1,
            'is_active' => true,
        ]);

        $category = Category::factory()->create();
        $occasion = Occasion::factory()->create(['is_active' => true]);
        $car = Car::factory()->withDriver()->create([
            'category_id' => $category->id,
            'daily_rate' => '10000.00',
        ]);
        $car->occasions()->attach($occasion->id);

        $this->app['auth']->forgetGuards();

        $start = CarbonImmutable::now('Asia/Kolkata')->addDays(4)->toDateString();
        $end = CarbonImmutable::now('Asia/Kolkata')->addDays(5)->toDateString();

        // Subtotal = 20000, 20% = 4000 capped at 3000 -> taxable 17000 -> 18% GST = 3060 -> total = 20060
        $this->postJson("/api/v1/cars/{$car->slug}/quote", [
            'start_date' => $start,
            'end_date' => $end,
            'occasion_id' => $occasion->id,
            'coupon_code' => 'royal20',
        ])->assertOk()
            ->assertJsonPath('data.subtotal', '20000.00')
            ->assertJsonPath('data.discount', '3000.00')
            ->assertJsonPath('data.gst_amount', '3060.00')
            ->assertJsonPath('data.total', '20060.00')
            ->assertJsonPath('data.coupon_code', 'ROYAL20');

        // Booking consumes the single usage limit
        $bookingRes = $this->withHeaders(['Idempotency-Key' => (string) Str::uuid()])
            ->postJson('/api/v1/bookings', [
                'car_id' => $car->id,
                'occasion_id' => $occasion->id,
                'start_date' => $start,
                'end_date' => $end,
                'coupon_code' => 'ROYAL20',
                'customer_name' => 'Coupon Guest',
                'email' => 'coupon@example.com',
                'phone' => '9876543210',
                'pickup_address' => 'Piplod, Surat',
                'accepted_total' => '20060.00',
                'accept_terms' => true,
            ])->assertStatus(201)
            ->assertJsonPath('data.coupon_code_snapshot', 'ROYAL20')
            ->assertJsonPath('data.discount', '3000.00')
            ->assertJsonPath('data.gst_amount', '3060.00')
            ->assertJsonPath('data.total', '20060.00');

        $this->assertSame(1, $coupon->fresh()->used_count);

        // Second booking attempt with exhausted coupon fails with 422
        $start2 = CarbonImmutable::now('Asia/Kolkata')->addDays(10)->toDateString();
        $end2 = CarbonImmutable::now('Asia/Kolkata')->addDays(11)->toDateString();

        $this->withHeaders(['Idempotency-Key' => (string) Str::uuid()])
            ->postJson('/api/v1/bookings', [
                'car_id' => $car->id,
                'occasion_id' => $occasion->id,
                'start_date' => $start2,
                'end_date' => $end2,
                'coupon_code' => 'ROYAL20',
                'customer_name' => 'Second Guest',
                'email' => 'second@example.com',
                'phone' => '9876543210',
                'pickup_address' => 'Valod, Gujarat',
                'accept_terms' => true,
            ])->assertStatus(422)
            ->assertJsonValidationErrors(['coupon_code']);

        $this->assertNotEmpty($bookingRes->json('data.reference'));
    }

    public function test_public_coupons_endpoint_returns_only_valid_offers(): void
    {
        Coupon::factory()->create(['code' => 'ACTIVE500', 'discount_type' => 'fixed', 'discount_value' => 500, 'is_active' => true]);
        Coupon::factory()->create(['code' => 'INACTIVE10', 'is_active' => false]);
        Coupon::factory()->create([
            'code' => 'EXPIRED10',
            'expires_at' => CarbonImmutable::now('Asia/Kolkata')->subDay()->toDateString(),
            'is_active' => true,
        ]);

        $res = $this->getJson('/api/v1/coupons')->assertOk();
        $codes = collect($res->json('data'))->pluck('code')->all();

        $this->assertContains('ACTIVE500', $codes);
        $this->assertNotContains('INACTIVE10', $codes);
        $this->assertNotContains('EXPIRED10', $codes);
    }
}
