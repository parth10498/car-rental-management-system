<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\Car;
use App\Models\Category;
use App\Models\Occasion;
use App\Models\User;
use Carbon\CarbonImmutable;
use Database\Seeders\RolesAndPermissionsSeeder;
use Database\Seeders\SettingsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Tests\TestCase;

class GstPricingTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([RolesAndPermissionsSeeder::class, SettingsSeeder::class]);
    }

    public function test_admin_can_update_gst_percent_and_quotes_and_bookings_calculate_and_snapshot_gst(): void
    {
        Mail::fake();

        $admin = User::factory()->create();
        $admin->assignRole('admin');

        $category = Category::factory()->create();
        $occasion = Occasion::factory()->create(['is_active' => true]);
        $car = Car::factory()->withDriver()->create([
            'category_id' => $category->id,
            'daily_rate' => '10000.00',
        ]);
        $car->occasions()->attach($occasion->id);

        // 1. Admin configures 18% GST dynamically via settings
        $this->actingAs($admin, 'web');
        $this->patchJson('/api/v1/admin/settings', ['gst_percent' => 18])
            ->assertOk()
            ->assertJsonPath('data.gst_percent', 18);

        // 2. Public site-settings reflects 18% GST
        $this->app['auth']->forgetGuards();
        $this->getJson('/api/v1/site-settings')
            ->assertOk()
            ->assertJsonPath('data.gst_percent', 18);

        // 3. Quote calculates 2 days * 10000 = 20000 subtotal + 18% GST (3600) = 23600 total
        $start = CarbonImmutable::now('Asia/Kolkata')->addDays(4)->toDateString();
        $end = CarbonImmutable::now('Asia/Kolkata')->addDays(5)->toDateString();

        $this->postJson("/api/v1/cars/{$car->slug}/quote", [
            'start_date' => $start,
            'end_date' => $end,
            'occasion_id' => $occasion->id,
        ])->assertOk()
            ->assertJsonPath('data.subtotal', '20000.00')
            ->assertJsonPath('data.gst_percent', '18.00')
            ->assertJsonPath('data.gst_amount', '3600.00')
            ->assertJsonPath('data.total', '23600.00');

        // 4. Booking persists GST snapshot accurately even if admin later changes GST %
        $bookingRes = $this->withHeaders(['Idempotency-Key' => (string) Str::uuid()])
            ->postJson('/api/v1/bookings', [
                'car_id' => $car->id,
                'occasion_id' => $occasion->id,
                'start_date' => $start,
                'end_date' => $end,
                'customer_name' => 'GST Guest',
                'email' => 'gst@example.com',
                'phone' => '9876543210',
                'pickup_address' => 'Piplod, Surat',
                'accepted_total' => '23600.00',
                'accept_terms' => true,
            ]);

        $bookingRes->assertStatus(201)
            ->assertJsonPath('data.subtotal', '20000.00')
            ->assertJsonPath('data.gst_percent_snapshot', '18.00')
            ->assertJsonPath('data.gst_amount', '3600.00')
            ->assertJsonPath('data.total', '23600.00');

        $booking = Booking::query()->where('reference', $bookingRes->json('data.reference'))->firstOrFail();

        // Change GST to 5%; existing booking retains immutable 18% snapshot
        $this->actingAs($admin, 'web');
        $this->patchJson('/api/v1/admin/settings', ['gst_percent' => 5])->assertOk();

        $this->getJson("/api/v1/admin/bookings/{$booking->id}")
            ->assertOk()
            ->assertJsonPath('data.gst_percent_snapshot', '18.00')
            ->assertJsonPath('data.gst_amount', '3600.00')
            ->assertJsonPath('data.total', '23600.00');
    }
}
