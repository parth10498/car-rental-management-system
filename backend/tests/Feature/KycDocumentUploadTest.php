<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\Car;
use App\Models\Category;
use App\Models\Driver;
use App\Models\Occasion;
use App\Models\User;
use Carbon\CarbonImmutable;
use Database\Seeders\RolesAndPermissionsSeeder;
use Database\Seeders\SettingsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Tests\TestCase;

class KycDocumentUploadTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([RolesAndPermissionsSeeder::class, SettingsSeeder::class]);
    }

    public function test_self_drive_booking_requires_driving_license_document_and_streams_privately_to_admin(): void
    {
        Storage::fake('local');
        Mail::fake();

        $category = Category::factory()->create();
        $occasion = Occasion::factory()->create(['is_active' => true]);
        $selfDriveCar = Car::factory()->create([
            'category_id' => $category->id,
            'driver_required' => false,
            'driver_id' => null,
        ]);
        $selfDriveCar->occasions()->attach($occasion->id);

        $date = CarbonImmutable::now('Asia/Kolkata')->addDays(5)->toDateString();

        // Missing driving_license_document on self-drive car -> 422
        $this->withHeaders(['Idempotency-Key' => (string) Str::uuid()])
            ->post('/api/v1/bookings', [
                'car_id' => $selfDriveCar->id,
                'occasion_id' => $occasion->id,
                'start_date' => $date,
                'end_date' => $date,
                'customer_name' => 'Self Drive Guest',
                'email' => 'selfdrive@example.com',
                'phone' => '9876543210',
                'pickup_address' => 'Piplod, Surat',
                'accept_terms' => '1',
            ], ['Accept' => 'application/json'])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['driving_license_document']);

        // Forged SVG renamed as license.jpg -> 422
        $fakeSvg = UploadedFile::fake()->createWithContent('evil.jpg', '<svg></svg>', 'image/jpeg');
        $this->withHeaders(['Idempotency-Key' => (string) Str::uuid()])
            ->post('/api/v1/bookings', [
                'car_id' => $selfDriveCar->id,
                'occasion_id' => $occasion->id,
                'start_date' => $date,
                'end_date' => $date,
                'customer_name' => 'Self Drive Guest',
                'email' => 'selfdrive@example.com',
                'phone' => '9876543210',
                'pickup_address' => 'Piplod, Surat',
                'accept_terms' => '1',
                'driving_license_document' => $fakeSvg,
            ], ['Accept' => 'application/json'])
            ->assertStatus(422);

        // Valid driving license + Aadhaar image -> 201
        $licenseImg = UploadedFile::fake()->image('dl.jpg', 400, 260);
        $aadhaarImg = UploadedFile::fake()->image('aadhaar.png', 400, 260);

        $res = $this->withHeaders(['Idempotency-Key' => (string) Str::uuid()])
            ->post('/api/v1/bookings', [
                'car_id' => $selfDriveCar->id,
                'occasion_id' => $occasion->id,
                'start_date' => $date,
                'end_date' => $date,
                'customer_name' => 'Self Drive Guest',
                'email' => 'selfdrive@example.com',
                'phone' => '9876543210',
                'pickup_address' => 'Piplod, Surat',
                'accept_terms' => '1',
                'driving_license_document' => $licenseImg,
                'aadhaar_document' => $aadhaarImg,
            ], ['Accept' => 'application/json']);

        $res->assertStatus(201)
            ->assertJsonPath('data.has_driving_license_document', true)
            ->assertJsonPath('data.has_aadhaar_document', true)
            ->assertJsonMissingPath('data.aadhaar_document_path')
            ->assertJsonMissingPath('data.driving_license_document_path');

        $booking = Booking::query()->where('reference', $res->json('data.reference'))->firstOrFail();
        Storage::disk('local')->assertExists($booking->driving_license_document_path);
        Storage::disk('local')->assertExists($booking->aadhaar_document_path);

        // Unauthenticated visitor (both JSON and browser Accept: text/html) receives clean 401 instead of Route [login] error
        $this->getJson("/api/v1/admin/bookings/{$booking->id}/documents/driving_license")
            ->assertStatus(401)
            ->assertJsonPath('code', 'UNAUTHENTICATED');

        $this->get("/api/v1/admin/bookings/{$booking->id}/documents/driving_license", ['Accept' => 'text/html'])
            ->assertStatus(401)
            ->assertJsonPath('code', 'UNAUTHENTICATED');

        // Authenticated admin can stream both documents
        $admin = User::factory()->create();
        $admin->assignRole('admin');
        $this->actingAs($admin, 'web');

        $this->get("/api/v1/admin/bookings/{$booking->id}/documents/driving_license")->assertOk();
        $this->get("/api/v1/admin/bookings/{$booking->id}/documents/aadhaar")->assertOk();
    }

    public function test_admin_can_upload_view_and_cleanup_driver_license_and_aadhaar_documents(): void
    {
        Storage::fake('local');

        $admin = User::factory()->create();
        $admin->assignRole('admin');
        $this->actingAs($admin, 'web');

        $licenseFile = UploadedFile::fake()->image('driver-dl.jpg', 500, 320);
        $aadhaarFile = UploadedFile::fake()->image('driver-aadhaar.png', 500, 320);

        $createRes = $this->post('/api/v1/admin/drivers', [
            'name' => 'Ramesh Patel',
            'phone' => '9825011223',
            'license_number' => 'GJ05-20190011223',
            'experience_years' => 9,
            'is_active' => '1',
            'license_document' => $licenseFile,
            'aadhaar_document' => $aadhaarFile,
        ], ['Accept' => 'application/json']);

        $createRes->assertStatus(201)
            ->assertJsonPath('data.has_license_document', true)
            ->assertJsonPath('data.has_aadhaar_document', true);

        $driver = Driver::query()->findOrFail($createRes->json('data.id'));
        $dlPath = $driver->license_document_path;
        $aadhaarPath = $driver->aadhaar_document_path;
        Storage::disk('local')->assertExists($dlPath);
        Storage::disk('local')->assertExists($aadhaarPath);

        $this->get("/api/v1/admin/drivers/{$driver->id}/documents/license")->assertOk();
        $this->get("/api/v1/admin/drivers/{$driver->id}/documents/aadhaar")->assertOk();

        // Deleting unassigned driver cleans up private document files
        $this->deleteJson("/api/v1/admin/drivers/{$driver->id}")->assertOk();
        Storage::disk('local')->assertMissing($dlPath);
        Storage::disk('local')->assertMissing($aadhaarPath);
    }
}
