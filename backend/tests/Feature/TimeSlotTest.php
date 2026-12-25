<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\Category;
use App\Models\Driver;
use App\Models\Occasion;
use App\Models\TimeSlot;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class TimeSlotTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        foreach (['cars.manage', 'bookings.view', 'bookings.confirm', 'bookings.cancel'] as $perm) {
            Permission::findOrCreate($perm, 'web');
        }
        $role = Role::findOrCreate('admin', 'web');
        $role->syncPermissions(['cars.manage', 'bookings.view', 'bookings.confirm', 'bookings.cancel']);
    }

    public function test_admin_can_manage_dynamic_time_slots_assign_to_car_and_quote_booking_uses_slot_pricing(): void
    {
        $admin = User::factory()->create();
        $admin->assignRole('admin');
        $this->actingAs($admin, 'web');

        // 1. Admin creates dynamic time slots (3h, 6h, 12h, 24h)
        $slot3 = $this->postJson('/api/v1/admin/time-slots', ['hours' => 3, 'name' => '3 Hours'])
            ->assertStatus(201)
            ->assertJsonPath('data.hours', 3)
            ->json('data.id');

        $slot6 = $this->postJson('/api/v1/admin/time-slots', ['hours' => 6, 'name' => '6 Hours'])
            ->assertStatus(201)
            ->json('data.id');

        $slot24 = $this->postJson('/api/v1/admin/time-slots', ['hours' => 24, 'name' => '24 Hours'])
            ->assertStatus(201)
            ->json('data.id');

        $category = Category::factory()->create();
        $occasion = Occasion::factory()->create();
        $driver = Driver::factory()->create();

        // 2. Create car with custom rate for 3h (7500.00) and auto fallback for 6h (daily_rate * 6/24 = 6000.00) and 24h
        $carRes = $this->postJson('/api/v1/admin/cars', [
            'category_id' => $category->id,
            'name' => 'S-Class Slot Sedan',
            'make' => 'Mercedes-Benz',
            'model' => 'S450',
            'seats' => 4,
            'transmission' => 'automatic',
            'fuel_type' => 'petrol',
            'color' => 'Obsidian Black',
            'daily_rate' => '24000.00',
            'status' => 'published',
            'driver_required' => true,
            'driver_id' => $driver->id,
            'occasion_ids' => [$occasion->id],
            'time_slots' => [
                ['time_slot_id' => $slot3, 'rate' => '7500.00'],
                ['time_slot_id' => $slot6, 'rate' => null],
                ['time_slot_id' => $slot24, 'rate' => '24000.00'],
            ],
        ])->assertStatus(201);

        $carId = $carRes->json('data.id');
        $carSlug = $carRes->json('data.slug');

        // Assigned slot cannot be deleted (409)
        $this->deleteJson("/api/v1/admin/time-slots/{$slot3}")
            ->assertStatus(409)
            ->assertJsonPath('code', 'TIME_SLOT_IN_USE');

        // Public time slots endpoint lists active slots
        $this->app['auth']->forgetGuards();
        $this->getJson('/api/v1/time-slots')
            ->assertOk()
            ->assertJsonCount(3, 'data');

        // Public car detail includes slots + computed effective_rate
        $this->getJson("/api/v1/cars/{$carSlug}")
            ->assertOk()
            ->assertJsonCount(3, 'data.time_slots')
            ->assertJsonPath('data.time_slots.0.hours', 3)
            ->assertJsonPath('data.time_slots.0.effective_rate', '7500.00')
            ->assertJsonPath('data.time_slots.1.hours', 6)
            ->assertJsonPath('data.time_slots.1.effective_rate', '6000.00');

        // 3. Quote and Guest Booking use selected slot price & snapshot
        $date = CarbonImmutable::now('Asia/Kolkata')->addDays(5)->toDateString();

        $this->postJson("/api/v1/cars/{$carSlug}/quote", [
            'start_date' => $date,
            'end_date' => $date,
            'occasion_id' => $occasion->id,
            'time_slot_id' => $slot3,
        ])->assertOk()
            ->assertJsonPath('data.time_slot_id', $slot3)
            ->assertJsonPath('data.time_slot_name', '3 Hours')
            ->assertJsonPath('data.time_slot_hours', 3)
            ->assertJsonPath('data.daily_rate', '7500.00')
            ->assertJsonPath('data.total', '7500.00');

        // Unassigned slot is rejected
        $unassignedSlot = TimeSlot::factory()->create(['hours' => 10, 'name' => '10 Hours', 'slug' => '10-hours']);
        $this->postJson("/api/v1/cars/{$carSlug}/quote", [
            'start_date' => $date,
            'end_date' => $date,
            'occasion_id' => $occasion->id,
            'time_slot_id' => $unassignedSlot->id,
        ])->assertStatus(422)->assertJsonValidationErrors(['time_slot_id']);

        $bookingRes = $this->postJson('/api/v1/bookings', [
            'car_id' => $carId,
            'occasion_id' => $occasion->id,
            'time_slot_id' => $slot3,
            'start_date' => $date,
            'end_date' => $date,
            'pickup_time' => '10:00',
            'customer_name' => 'Karan Mehta',
            'email' => 'karan@example.com',
            'phone' => '9876543210',
            'pickup_address' => '14 Dumas Road, Surat',
            'pickup_map_url' => 'https://maps.google.com/?q=21.1702,72.8311',
            'accept_terms' => true,
        ], ['Idempotency-Key' => Str::uuid()->toString()]);

        $bookingRes->assertStatus(201)
            ->assertJsonPath('data.time_slot_id', $slot3)
            ->assertJsonPath('data.time_slot_name', '3 Hours')
            ->assertJsonPath('data.time_slot_hours', 3)
            ->assertJsonPath('data.pickup_time', '10:00')
            ->assertJsonPath('data.end_time', '13:00')
            ->assertJsonPath('data.pickup_address', '14 Dumas Road, Surat')
            ->assertJsonPath('data.pickup_map_url', 'https://maps.google.com/?q=21.1702,72.8311')
            ->assertJsonPath('data.driver_required', true)
            ->assertJsonPath('data.driver_name', $driver->name)
            ->assertJsonPath('data.total', '7500.00');

        // 4. Confirm the 10:00-13:00 booking and verify hourly availability & overlap rules
        $this->actingAs($admin, 'web');
        $bookingRef = $bookingRes->json('data.reference');
        $bookingId = Booking::query()->where('reference', $bookingRef)->value('id');
        $this->postJson("/api/v1/admin/bookings/{$bookingId}/confirm", ['reason' => 'Confirmed morning slot'])
            ->assertOk();

        $this->app['auth']->forgetGuards();
        $this->getJson("/api/v1/cars/{$carSlug}/availability?start_date={$date}&end_date={$date}")
            ->assertOk()
            ->assertJsonPath('data.unavailable_windows.0.pickup_time', '10:00')
            ->assertJsonPath('data.unavailable_windows.0.end_time', '13:00');

        // Overlapping window (12:00 - 15:00) is unavailable
        $this->postJson("/api/v1/cars/{$carSlug}/quote", [
            'start_date' => $date,
            'end_date' => $date,
            'occasion_id' => $occasion->id,
            'time_slot_id' => $slot3,
            'pickup_time' => '12:00',
        ])->assertOk()->assertJsonPath('data.is_available', false);

        $this->postJson('/api/v1/bookings', [
            'car_id' => $carId,
            'occasion_id' => $occasion->id,
            'time_slot_id' => $slot3,
            'start_date' => $date,
            'end_date' => $date,
            'pickup_time' => '12:00',
            'customer_name' => 'Overlap Guest',
            'email' => 'overlap@example.com',
            'phone' => '9876543211',
            'pickup_address' => 'Piplod, Surat',
            'accept_terms' => true,
        ], ['Idempotency-Key' => Str::uuid()->toString()])
            ->assertStatus(409)
            ->assertJsonPath('code', 'DATE_CONFLICT');

        // Non-overlapping window on the SAME date (14:00 - 17:00) is available and succeeds
        $this->postJson("/api/v1/cars/{$carSlug}/quote", [
            'start_date' => $date,
            'end_date' => $date,
            'occasion_id' => $occasion->id,
            'time_slot_id' => $slot3,
            'pickup_time' => '14:00',
        ])->assertOk()->assertJsonPath('data.is_available', true);

        $laterBooking = $this->postJson('/api/v1/bookings', [
            'car_id' => $carId,
            'occasion_id' => $occasion->id,
            'time_slot_id' => $slot3,
            'start_date' => $date,
            'end_date' => $date,
            'pickup_time' => '14:00',
            'customer_name' => 'Afternoon Guest',
            'email' => 'afternoon@example.com',
            'phone' => '9876543212',
            'pickup_address' => 'Vesu, Surat',
            'accept_terms' => true,
        ], ['Idempotency-Key' => Str::uuid()->toString()]);

        $laterBooking->assertStatus(201)
            ->assertJsonPath('data.pickup_time', '14:00')
            ->assertJsonPath('data.end_time', '17:00');

        // 5. Overnight 11:30 PM + 12 Hours slot sets return date to next day while billing 1 package (NOT 2 days)
        $this->actingAs($admin, 'web');
        $slot12Id = $this->postJson('/api/v1/admin/time-slots', ['hours' => 12, 'name' => '12 Hours'])
            ->assertStatus(201)
            ->json('data.id');
        $this->patchJson("/api/v1/admin/cars/{$carId}", [
            'time_slots' => [
                ['time_slot_id' => $slot3, 'rate' => '7500.00'],
                ['time_slot_id' => $slot6, 'rate' => null],
                ['time_slot_id' => $slot12Id, 'rate' => '18000.00'],
                ['time_slot_id' => $slot24, 'rate' => '24000.00'],
            ],
        ])->assertOk();

        $this->app['auth']->forgetGuards();
        $overnightDate = CarbonImmutable::now('Asia/Kolkata')->addDays(8)->toDateString();
        $nextDay = CarbonImmutable::now('Asia/Kolkata')->addDays(9)->toDateString();

        $this->postJson("/api/v1/cars/{$carSlug}/quote", [
            'start_date' => $overnightDate,
            'end_date' => $nextDay,
            'occasion_id' => $occasion->id,
            'time_slot_id' => $slot12Id,
            'pickup_time' => '23:30',
        ])->assertOk()
            ->assertJsonPath('data.start_date', $overnightDate)
            ->assertJsonPath('data.end_date', $nextDay)
            ->assertJsonPath('data.pickup_time', '23:30')
            ->assertJsonPath('data.end_time', '11:30')
            ->assertJsonPath('data.rental_days', 1)
            ->assertJsonPath('data.total', '18000.00');
    }
}
