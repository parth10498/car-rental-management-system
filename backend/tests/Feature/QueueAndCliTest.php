<?php

namespace Tests\Feature;

use App\Jobs\SendBookingNotificationJob;
use App\Jobs\SendWhatsAppLeadWebhookJob;
use App\Models\Car;
use App\Models\Category;
use App\Models\Occasion;
use App\Models\User;
use Carbon\CarbonImmutable;
use Database\Seeders\RolesAndPermissionsSeeder;
use Database\Seeders\SettingsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Str;
use Tests\TestCase;

class QueueAndCliTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([RolesAndPermissionsSeeder::class, SettingsSeeder::class]);
    }

    public function test_booking_lifecycle_dispatches_expected_notification_jobs(): void
    {
        Queue::fake();

        $category = Category::factory()->create();
        $occasion = Occasion::factory()->create(['is_active' => true]);
        $car = Car::factory()->withDriver()->create(['category_id' => $category->id]);
        $car->occasions()->attach($occasion->id);

        $admin = User::factory()->create();
        $admin->assignRole('admin');

        $start = CarbonImmutable::now('Asia/Kolkata')->addDays(6)->toDateString();

        $res = $this->withHeaders(['Idempotency-Key' => (string) Str::uuid()])
            ->postJson('/api/v1/bookings', [
                'car_id' => $car->id,
                'occasion_id' => $occasion->id,
                'start_date' => $start,
                'end_date' => $start,
                'customer_name' => 'Queue Tester',
                'email' => 'queue@example.com',
                'phone' => '9876543210',
                'pickup_address' => 'City Center, Surat',
                'accept_terms' => true,
            ]);
        $res->assertStatus(201);

        Queue::assertPushed(SendBookingNotificationJob::class, fn ($job) => $job->eventType === 'submitted');
        Queue::assertPushed(SendBookingNotificationJob::class, fn ($job) => $job->eventType === 'admin_new');
        Queue::assertPushed(SendWhatsAppLeadWebhookJob::class);
    }

    public function test_create_admin_artisan_command_provisions_admin_role(): void
    {
        $this->artisan('app:create-admin', [
            '--name' => 'CLI Admin',
            '--email' => 'cli.admin@example.com',
            '--password' => 'SecureCliPass123',
        ])->assertExitCode(0);

        $user = User::query()->where('email', 'cli.admin@example.com')->first();
        $this->assertNotNull($user);
        $this->assertTrue($user->hasRole('admin'));
    }
}
