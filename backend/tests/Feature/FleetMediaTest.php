<?php

namespace Tests\Feature;

use App\Enums\CarStatus;
use App\Models\Car;
use App\Models\Category;
use App\Models\Driver;
use App\Models\Occasion;
use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Database\Seeders\SettingsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class FleetMediaTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([RolesAndPermissionsSeeder::class, SettingsSeeder::class]);
    }

    public function test_admin_can_create_update_archive_car_and_upload_valid_images(): void
    {
        Storage::fake('public');

        $admin = User::factory()->create();
        $admin->assignRole('admin');
        $this->actingAs($admin, 'web');

        $category = Category::factory()->create();
        $occasion = Occasion::factory()->create();

        $createRes = $this->postJson('/api/v1/admin/cars', [
            'category_id' => $category->id,
            'name' => 'Bentley Flying Spur',
            'make' => 'Bentley',
            'model' => 'Flying Spur',
            'year' => 2024,
            'seats' => 4,
            'transmission' => 'automatic',
            'fuel_type' => 'petrol',
            'color' => 'Pearl White',
            'daily_rate' => '55000.00',
            'status' => 'published',
            'is_featured' => true,
            'occasion_ids' => [$occasion->id],
            'rates' => [
                ['occasion_id' => $occasion->id, 'daily_rate' => '60000.00'],
            ],
        ]);
        $createRes->assertStatus(201);
        $carId = $createRes->json('data.id');

        // Upload real GD JPEG
        $jpeg = UploadedFile::fake()->image('bentley.jpg', 800, 600);
        $uploadRes = $this->post("/api/v1/admin/cars/{$carId}/images", [
            'images' => [$jpeg],
            'alt_text' => 'Bentley exterior',
            'is_primary' => true,
        ], ['Accept' => 'application/json']);
        $uploadRes->assertStatus(201);

        $imageId = $uploadRes->json('data.0.id');
        $this->assertCount(2, Storage::disk('public')->allFiles("cars/{$carId}"));

        // Delete image removes files after commit
        $this->deleteJson("/api/v1/admin/cars/{$carId}/images/{$imageId}")->assertOk();
        $this->assertCount(0, Storage::disk('public')->allFiles("cars/{$carId}"));

        // Archive car
        $this->deleteJson("/api/v1/admin/cars/{$carId}")
            ->assertOk()
            ->assertJsonPath('data.status', CarStatus::Archived->value);
    }

    public function test_invalid_svg_upload_is_rejected_with_no_orphan_files(): void
    {
        Storage::fake('public');

        $admin = User::factory()->create();
        $admin->assignRole('admin');
        $this->actingAs($admin, 'web');

        $car = Car::factory()->create();
        $svg = UploadedFile::fake()->createWithContent('evil.svg', '<svg><script>alert(1)</script></svg>', 'image/svg+xml');

        $this->post("/api/v1/admin/cars/{$car->id}/images", [
            'images' => [$svg],
        ], ['Accept' => 'application/json'])->assertStatus(422);

        $this->assertCount(0, Storage::disk('public')->allFiles("cars/{$car->id}"));
    }

    public function test_admin_can_manage_drivers_and_assign_mandatory_driver_to_car(): void
    {
        $admin = User::factory()->create();
        $admin->assignRole('admin');
        $this->actingAs($admin, 'web');

        $category = Category::factory()->create();

        // Create driver
        $driverRes = $this->postJson('/api/v1/admin/drivers', [
            'name' => 'Mahesh Solanki',
            'phone' => '9876543210',
            'license_number' => 'gj05-20201234',
            'experience_years' => 8,
            'languages' => 'English, Gujarati',
            'is_active' => true,
        ]);
        $driverRes->assertStatus(201)
            ->assertJsonPath('data.phone', '+919876543210')
            ->assertJsonPath('data.license_number', 'GJ05-20201234');
        $driverId = $driverRes->json('data.id');

        // Creating a car with driver_required=true and no driver_id fails 422
        $this->postJson('/api/v1/admin/cars', [
            'category_id' => $category->id,
            'name' => 'Chauffeur Sedan',
            'make' => 'Mercedes-Benz',
            'model' => 'E-Class',
            'seats' => 4,
            'transmission' => 'automatic',
            'fuel_type' => 'petrol',
            'color' => 'Black',
            'daily_rate' => '18000.00',
            'status' => 'published',
            'driver_required' => true,
        ])->assertStatus(422)->assertJsonValidationErrors(['driver_id']);

        // Creating with driver_id succeeds
        $carRes = $this->postJson('/api/v1/admin/cars', [
            'category_id' => $category->id,
            'name' => 'Chauffeur Sedan',
            'make' => 'Mercedes-Benz',
            'model' => 'E-Class',
            'seats' => 4,
            'transmission' => 'automatic',
            'fuel_type' => 'petrol',
            'color' => 'Black',
            'daily_rate' => '18000.00',
            'status' => 'published',
            'driver_required' => true,
            'driver_id' => $driverId,
        ]);
        $carRes->assertStatus(201)
            ->assertJsonPath('data.driver_required', true)
            ->assertJsonPath('data.driver.name', 'Mahesh Solanki');
        $carSlug = $carRes->json('data.slug');

        // Assigned driver cannot be deleted (409)
        $this->deleteJson("/api/v1/admin/drivers/{$driverId}")
            ->assertStatus(409)
            ->assertJsonPath('code', 'DRIVER_IN_USE');

        // Public car detail shows driver_required + safe driver details without phone/license PII
        auth()->guard('web')->logout();
        $this->app['auth']->forgetGuards();
        $pub = $this->getJson("/api/v1/cars/{$carSlug}");
        $pub->assertOk()
            ->assertJsonPath('data.driver_required', true)
            ->assertJsonPath('data.driver.name', 'Mahesh Solanki')
            ->assertJsonPath('data.driver.experience_years', 8)
            ->assertJsonMissingPath('data.driver.phone')
            ->assertJsonMissingPath('data.driver.license_number');
    }
}
