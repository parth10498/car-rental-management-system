<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Database\Seeders\SettingsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AuthAndPermissionsTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([RolesAndPermissionsSeeder::class, SettingsSeeder::class]);
    }

    public function test_unauthenticated_admin_endpoints_return_401(): void
    {
        $this->getJson('/api/v1/admin/dashboard')->assertStatus(401);
        $this->getJson('/api/v1/admin/bookings')->assertStatus(401);
        $this->getJson('/api/v1/admin/settings')->assertStatus(401);
        $this->getJson('/api/v1/auth/me')->assertStatus(401);
    }

    public function test_admin_can_login_view_me_update_profile_and_logout(): void
    {
        $admin = User::factory()->create([
            'email' => 'boss@example.com',
            'password' => Hash::make('StrongPass123!'),
        ]);
        $admin->assignRole('admin');

        $this->postJson('/api/v1/auth/login', [
            'email' => 'boss@example.com',
            'password' => 'WrongPass123!',
        ])->assertStatus(422);

        $this->postJson('/api/v1/auth/login', [
            'email' => 'boss@example.com',
            'password' => 'StrongPass123!',
        ])
            ->assertOk()
            ->assertJsonPath('data.email', 'boss@example.com');

        $this->getJson('/api/v1/auth/me')
            ->assertOk()
            ->assertJsonPath('data.email', 'boss@example.com');

        $this->putJson('/api/v1/admin/profile', [
            'name' => 'Updated Admin',
            'email' => 'boss@example.com',
        ])
            ->assertOk()
            ->assertJsonPath('data.name', 'Updated Admin');

        $this->postJson('/api/v1/auth/logout')->assertOk();
    }

    public function test_staff_without_permission_receives_403_on_restricted_actions(): void
    {
        $staff = User::factory()->create();
        $staff->assignRole('staff');
        $staff->givePermissionTo('bookings.view');

        $booking = Booking::factory()->create();

        $this->actingAs($staff, 'web');

        $this->getJson('/api/v1/admin/bookings')->assertOk();
        $this->postJson("/api/v1/admin/bookings/{$booking->id}/confirm")->assertStatus(403);
        $this->getJson('/api/v1/admin/settings')->assertStatus(403);
        $this->postJson('/api/v1/admin/cars', [])->assertStatus(403);
    }
}
