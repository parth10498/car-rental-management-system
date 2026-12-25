<?php

namespace Tests\Feature;

use App\Jobs\SendWhatsAppLeadWebhookJob;
use App\Models\Booking;
use App\Models\Car;
use App\Models\Category;
use App\Models\Driver;
use App\Models\Occasion;
use App\Models\TimeSlot;
use App\Models\User;
use Carbon\CarbonImmutable;
use Database\Seeders\RolesAndPermissionsSeeder;
use Database\Seeders\SettingsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request as HttpClientRequest;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use RuntimeException;
use Tests\TestCase;

class WhatsAppLeadWebhookTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([RolesAndPermissionsSeeder::class, SettingsSeeder::class]);
    }

    public function test_webhook_settings_are_admin_only_and_excluded_from_public_site_settings(): void
    {
        $admin = User::factory()->create();
        $admin->assignRole('admin');

        $this->actingAs($admin, 'web');
        $this->patchJson('/api/v1/admin/settings', [
            'whatsapp_lead_webhook_enabled' => true,
            'whatsapp_lead_webhook_url' => 'https://hook.example.com/royaldrive-leads',
            'whatsapp_lead_webhook_secret' => 'super-secret-token',
        ])
            ->assertOk()
            ->assertJsonPath('data.whatsapp_lead_webhook_enabled', true)
            ->assertJsonPath('data.whatsapp_lead_webhook_url', 'https://hook.example.com/royaldrive-leads')
            ->assertJsonPath('data.whatsapp_lead_webhook_secret', 'super-secret-token');

        $this->app['auth']->forgetGuards();
        $publicRes = $this->getJson('/api/v1/site-settings')->assertOk();

        $publicData = $publicRes->json('data');
        $this->assertArrayNotHasKey('whatsapp_lead_webhook_enabled', $publicData);
        $this->assertArrayNotHasKey('whatsapp_lead_webhook_url', $publicData);
        $this->assertArrayNotHasKey('whatsapp_lead_webhook_secret', $publicData);
    }

    public function test_enabling_webhook_without_url_is_rejected_with_validation_error(): void
    {
        $admin = User::factory()->create();
        $admin->assignRole('admin');

        $this->actingAs($admin, 'web');
        $this->patchJson('/api/v1/admin/settings', [
            'whatsapp_lead_webhook_enabled' => true,
            'whatsapp_lead_webhook_url' => '',
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['whatsapp_lead_webhook_url']);
    }

    public function test_booking_submission_sends_signed_whatsapp_lead_webhook_payload(): void
    {
        Mail::fake();
        Http::fake([
            'https://hook.example.com/*' => Http::response(['ok' => true], 200),
        ]);

        $admin = User::factory()->create();
        $admin->assignRole('admin');

        $this->actingAs($admin, 'web');
        $this->patchJson('/api/v1/admin/settings', [
            'gst_percent' => 18,
            'whatsapp_lead_webhook_enabled' => true,
            'whatsapp_lead_webhook_url' => 'https://hook.example.com/leads',
            'whatsapp_lead_webhook_secret' => 'whsec_test_123',
        ])->assertOk();

        $this->app['auth']->forgetGuards();

        $category = Category::factory()->create(['name' => 'Luxury Sedan']);
        $occasion = Occasion::factory()->create(['name' => 'Wedding', 'is_active' => true]);
        $driver = Driver::factory()->create(['name' => 'Vikram Solanki', 'phone' => '+919825011223']);
        $slot = TimeSlot::query()->create([
            'name' => '12 Hours',
            'slug' => '12-hours',
            'hours' => 12,
            'is_active' => true,
            'sort_order' => 1,
        ]);

        $car = Car::factory()->withDriver()->create([
            'category_id' => $category->id,
            'driver_id' => $driver->id,
            'name' => 'BMW 7 Series',
            'daily_rate' => '20000.00',
        ]);
        $car->occasions()->attach($occasion->id);
        $car->timeSlots()->attach($slot->id, ['rate' => '12000.00']);

        $start = CarbonImmutable::now('Asia/Kolkata')->addDays(5)->toDateString();

        $res = $this->withHeaders(['Idempotency-Key' => (string) Str::uuid()])
            ->postJson('/api/v1/bookings', [
                'car_id' => $car->id,
                'occasion_id' => $occasion->id,
                'time_slot_id' => $slot->id,
                'start_date' => $start,
                'end_date' => $start,
                'pickup_time' => '10:30',
                'customer_name' => 'Karan Mehta',
                'email' => 'karan@example.com',
                'phone' => '9876543210',
                'pickup_address' => '14 Dumas Road, Piplod, Surat',
                'pickup_map_url' => 'https://maps.google.com/?q=21.159,72.775',
                'accept_terms' => true,
            ]);

        $res->assertStatus(201);
        $reference = $res->json('data.reference');

        Http::assertSent(function (HttpClientRequest $request) use ($reference) {
            $body = $request->body();
            $decoded = json_decode($body, true);
            $expectedSignature = 'sha256='.hash_hmac('sha256', $body, 'whsec_test_123');

            return $request->url() === 'https://hook.example.com/leads'
                && $request->hasHeader('X-Webhook-Secret', 'whsec_test_123')
                && $request->hasHeader('X-Webhook-Signature', $expectedSignature)
                && ($decoded['event'] ?? null) === 'booking.lead.created'
                && ($decoded['is_test'] ?? null) === false
                && ($decoded['booking']['reference'] ?? null) === $reference
                && ($decoded['booking']['customer_name'] ?? null) === 'Karan Mehta'
                && ($decoded['booking']['car_name'] ?? null) === 'BMW 7 Series'
                && ($decoded['booking']['driver_mode'] ?? null) === 'With Driver'
                && ($decoded['booking']['pickup_address'] ?? null) === '14 Dumas Road, Piplod, Surat'
                && str_contains((string) ($decoded['whatsapp_message'] ?? ''), $reference)
                && str_contains((string) ($decoded['whatsapp_message'] ?? ''), 'Karan Mehta');
        });
    }

    public function test_disabled_webhook_does_not_dispatch_http_requests(): void
    {
        Mail::fake();
        Http::fake();

        $category = Category::factory()->create();
        $occasion = Occasion::factory()->create(['is_active' => true]);
        $car = Car::factory()->withDriver()->create(['category_id' => $category->id]);
        $car->occasions()->attach($occasion->id);

        $start = CarbonImmutable::now('Asia/Kolkata')->addDays(6)->toDateString();

        $this->withHeaders(['Idempotency-Key' => (string) Str::uuid()])
            ->postJson('/api/v1/bookings', [
                'car_id' => $car->id,
                'occasion_id' => $occasion->id,
                'start_date' => $start,
                'end_date' => $start,
                'customer_name' => 'No Webhook Guest',
                'email' => 'nowebhook@example.com',
                'phone' => '9876543210',
                'pickup_address' => 'Valod, Gujarat',
                'accept_terms' => true,
            ])
            ->assertStatus(201);

        Http::assertNothingSent();
    }

    public function test_failed_webhook_throws_runtime_exception_so_queue_can_retry(): void
    {
        Mail::fake();
        Http::fake([
            'https://hook.example.com/*' => Http::response('Bad Gateway', 502),
        ]);

        $admin = User::factory()->create();
        $admin->assignRole('admin');
        $this->actingAs($admin, 'web');
        $this->patchJson('/api/v1/admin/settings', [
            'whatsapp_lead_webhook_enabled' => true,
            'whatsapp_lead_webhook_url' => 'https://hook.example.com/fail',
        ])->assertOk();

        $this->app['auth']->forgetGuards();

        $category = Category::factory()->create();
        $occasion = Occasion::factory()->create(['is_active' => true]);
        $car = Car::factory()->withDriver()->create(['category_id' => $category->id]);
        $car->occasions()->attach($occasion->id);

        $booking = Booking::factory()->create([
            'car_id' => $car->id,
            'occasion_id' => $occasion->id,
        ]);

        $this->expectException(RuntimeException::class);
        $this->expectExceptionMessage('Webhook endpoint responded with HTTP 502.');

        SendWhatsAppLeadWebhookJob::dispatchSync($booking->id);
    }

    public function test_admin_can_send_test_webhook_lead_and_guests_are_blocked(): void
    {
        Http::fake([
            'https://hook.example.com/*' => Http::response(['received' => true], 200),
        ]);

        $this->postJson('/api/v1/admin/settings/test-webhook', [
            'url' => 'https://hook.example.com/test',
        ])->assertStatus(401);

        $admin = User::factory()->create();
        $admin->assignRole('admin');
        $this->actingAs($admin, 'web');

        $res = $this->postJson('/api/v1/admin/settings/test-webhook', [
            'url' => 'https://hook.example.com/test',
            'secret' => 'draft-secret',
        ]);

        $res->assertOk()
            ->assertJsonPath('data.http_status', 200)
            ->assertJsonPath('data.payload.is_test', true)
            ->assertJsonPath('data.payload.event', 'booking.lead.test');

        $this->assertStringContainsString('[TEST LEAD]', (string) $res->json('data.payload.whatsapp_message'));

        Http::assertSent(function (HttpClientRequest $request) {
            return $request->url() === 'https://hook.example.com/test'
                && $request->hasHeader('X-Webhook-Secret', 'draft-secret');
        });
    }
}
