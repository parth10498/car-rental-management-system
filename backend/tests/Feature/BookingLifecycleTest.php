<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\Car;
use App\Models\CarRate;
use App\Models\CarReservedDate;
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

class BookingLifecycleTest extends TestCase
{
    use RefreshDatabase;

    private Car $car;

    private Occasion $occasion;

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([RolesAndPermissionsSeeder::class, SettingsSeeder::class]);

        $category = Category::factory()->create();
        $this->occasion = Occasion::factory()->create(['is_active' => true]);
        $this->car = Car::factory()->withDriver()->create([
            'category_id' => $category->id,
            'daily_rate' => '10000.00',
        ]);
        $this->car->occasions()->attach($this->occasion->id);
        CarRate::query()->create([
            'car_id' => $this->car->id,
            'occasion_id' => $this->occasion->id,
            'daily_rate' => '12000.00',
        ]);

        $this->admin = User::factory()->create();
        $this->admin->assignRole('admin');
    }

    public function test_idempotent_booking_submission_and_quote_change_conflict(): void
    {
        Mail::fake();

        $start = CarbonImmutable::now('Asia/Kolkata')->addDays(5)->toDateString();
        $end = CarbonImmutable::now('Asia/Kolkata')->addDays(7)->toDateString();
        $key = (string) Str::uuid();

        $payload = [
            'car_id' => $this->car->id,
            'occasion_id' => $this->occasion->id,
            'start_date' => $start,
            'end_date' => $end,
            'customer_name' => 'Riya Kapoor',
            'email' => 'riya@example.com',
            'phone' => '9876543210',
            'pickup_address' => 'Athwa Gate, Surat',
            'dropoff_address' => 'Vesu, Surat',
            'notes' => 'Wedding arrival',
            'accepted_total' => '36000.00',
            'accept_terms' => true,
        ];

        // Stale accepted_total -> 409 QUOTE_CHANGED
        $stalePayload = $payload;
        $stalePayload['accepted_total'] = '30000.00';
        $this->withHeaders(['Idempotency-Key' => (string) Str::uuid()])
            ->postJson('/api/v1/bookings', $stalePayload)
            ->assertStatus(409)
            ->assertJsonPath('code', 'QUOTE_CHANGED');

        // First valid submission -> 201
        $first = $this->withHeaders(['Idempotency-Key' => $key])
            ->postJson('/api/v1/bookings', $payload);
        $first->assertStatus(201)
            ->assertJsonPath('data.status', 'pending')
            ->assertJsonPath('data.total', '36000.00');
        $ref = $first->json('data.reference');

        // Exact replay -> 200 with same reference
        $replay = $this->withHeaders(['Idempotency-Key' => $key])
            ->postJson('/api/v1/bookings', $payload);
        $replay->assertStatus(200)
            ->assertJsonPath('data.reference', $ref);
        $this->assertSame(1, Booking::query()->count());

        // Same key with changed payload -> 409 IDEMPOTENCY_CONFLICT
        $changed = $payload;
        $changed['customer_name'] = 'Different Name';
        $this->withHeaders(['Idempotency-Key' => $key])
            ->postJson('/api/v1/bookings', $changed)
            ->assertStatus(409)
            ->assertJsonPath('code', 'IDEMPOTENCY_CONFLICT');
    }

    public function test_overlapping_pending_requests_confirm_cancel_adjacent_and_transitions(): void
    {
        Mail::fake();

        $d1 = CarbonImmutable::now('Asia/Kolkata')->addDays(10)->toDateString();
        $d2 = CarbonImmutable::now('Asia/Kolkata')->addDays(11)->toDateString();
        $d3 = CarbonImmutable::now('Asia/Kolkata')->addDays(12)->toDateString();
        $d4 = CarbonImmutable::now('Asia/Kolkata')->addDays(13)->toDateString();

        // Two overlapping pending requests (d1..d2 and d2..d3 overlap on last/first day d2)
        $b1 = $this->submitBooking($d1, $d2);
        $b2 = $this->submitBooking($d2, $d3);
        // Adjacent non-overlapping pending request (d3..d4 overlaps d3 with b2, or d3..d4 does not overlap d1..d2!)
        $b3 = $this->submitBooking($d3, $d4);

        $this->actingAs($this->admin, 'web');

        // Confirm b1 (reserves d1, d2)
        $this->postJson("/api/v1/admin/bookings/{$b1->id}/confirm")
            ->assertOk()
            ->assertJsonPath('data.status', 'confirmed');
        $this->assertSame(2, CarReservedDate::query()->where('booking_id', $b1->id)->count());

        // Confirm overlapping b2 fails with 409
        $this->postJson("/api/v1/admin/bookings/{$b2->id}/confirm")
            ->assertStatus(409)
            ->assertJsonPath('code', 'DATE_CONFLICT');

        // Confirm adjacent non-overlapping b3 (d3..d4) succeeds!
        $this->postJson("/api/v1/admin/bookings/{$b3->id}/confirm")
            ->assertOk()
            ->assertJsonPath('data.status', 'confirmed');

        // Reject b2 requires reason and leaves inventory untouched
        $this->postJson("/api/v1/admin/bookings/{$b2->id}/reject", [])->assertStatus(422);
        $this->postJson("/api/v1/admin/bookings/{$b2->id}/reject", ['reason' => 'Dates already booked'])
            ->assertOk()
            ->assertJsonPath('data.status', 'rejected');

        // Invalid transition: cannot confirm rejected booking
        $this->postJson("/api/v1/admin/bookings/{$b2->id}/confirm")
            ->assertStatus(409)
            ->assertJsonPath('code', 'INVALID_STATUS_TRANSITION');

        // Cancel confirmed b1 releases d1, d2
        $this->postJson("/api/v1/admin/bookings/{$b1->id}/cancel", ['reason' => 'Customer rescheduled'])
            ->assertOk()
            ->assertJsonPath('data.status', 'cancelled');
        $this->assertSame(0, CarReservedDate::query()->where('booking_id', $b1->id)->count());

        // Complete b3 before end date fails with 409 COMPLETION_TOO_EARLY
        $this->postJson("/api/v1/admin/bookings/{$b3->id}/complete")
            ->assertStatus(409)
            ->assertJsonPath('code', 'COMPLETION_TOO_EARLY');

        // Calendar returns exclusive end date (+1 day) for FullCalendar
        $cal = $this->getJson("/api/v1/admin/calendar?start={$d1}&end={$d4}&car_id={$this->car->id}");
        $cal->assertOk();
        $b3Event = collect($cal->json('data.events'))->firstWhere('entity_id', $b3->id);
        $this->assertSame($d3, $b3Event['start']);
        $this->assertSame(CarbonImmutable::parse($d4)->addDay()->toDateString(), $b3Event['end']);
    }

    public function test_csv_export_neutralizes_formulas_and_notification_failure_does_not_rollback(): void
    {
        Mail::shouldReceive('to')->andThrow(new \RuntimeException('SMTP down'));

        $start = CarbonImmutable::now('Asia/Kolkata')->addDays(15)->toDateString();
        $res = $this->withHeaders(['Idempotency-Key' => (string) Str::uuid()])
            ->postJson('/api/v1/bookings', [
                'car_id' => $this->car->id,
                'occasion_id' => $this->occasion->id,
                'start_date' => $start,
                'end_date' => $start,
                'customer_name' => '=cmd|calc',
                'email' => 'formula@example.com',
                'phone' => '9876543210',
                'pickup_address' => '+SUM(1,2) Street',
                'accept_terms' => true,
            ]);

        // Booking persisted despite mail transport failure!
        $res->assertStatus(201);
        $this->assertSame(1, Booking::query()->count());

        $this->actingAs($this->admin, 'web');
        $csvRes = $this->get('/api/v1/admin/reports/export');
        $csvRes->assertOk();
        $csvBody = $csvRes->getContent();
        $this->assertStringContainsString("'=cmd|calc", $csvBody);
        $this->assertStringContainsString("'+SUM(1,2) Street", $csvBody);
    }

    private function submitBooking(string $start, string $end): Booking
    {
        $res = $this->withHeaders(['Idempotency-Key' => (string) Str::uuid()])
            ->postJson('/api/v1/bookings', [
                'car_id' => $this->car->id,
                'occasion_id' => $this->occasion->id,
                'start_date' => $start,
                'end_date' => $end,
                'customer_name' => 'Guest User',
                'email' => 'guest@example.com',
                'phone' => '9876543210',
                'pickup_address' => 'City Center, Surat',
                'accept_terms' => true,
            ]);

        $res->assertStatus(201);

        return Booking::query()->where('reference', $res->json('data.reference'))->firstOrFail();
    }
}
