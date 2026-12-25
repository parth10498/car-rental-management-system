<?php

namespace Tests\Feature;

use App\Enums\CarStatus;
use App\Models\AvailabilityBlock;
use App\Models\Car;
use App\Models\CarReservedDate;
use App\Models\Category;
use App\Models\Occasion;
use App\Models\User;
use Carbon\CarbonImmutable;
use Database\Seeders\RolesAndPermissionsSeeder;
use Database\Seeders\SettingsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PublicCatalogAndEnquiryTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([SettingsSeeder::class]);
    }

    public function test_public_cars_list_hides_draft_and_archived_and_filters_by_availability(): void
    {
        $sedans = Category::factory()->create(['slug' => 'sedans', 'is_active' => true]);
        $wedding = Occasion::factory()->create(['slug' => 'wedding', 'is_active' => true]);

        $publishedAvailable = Car::factory()->create([
            'category_id' => $sedans->id,
            'name' => 'Alpha Sedan',
            'slug' => 'alpha-sedan',
            'daily_rate' => '15000.00',
            'status' => CarStatus::Published,
        ]);
        $publishedAvailable->occasions()->attach($wedding->id);

        $publishedBlocked = Car::factory()->create([
            'category_id' => $sedans->id,
            'name' => 'Beta Sedan',
            'slug' => 'beta-sedan',
            'daily_rate' => '12000.00',
            'status' => CarStatus::Published,
        ]);
        $publishedBlocked->occasions()->attach($wedding->id);

        $draftCar = Car::factory()->draft()->create([
            'category_id' => $sedans->id,
            'slug' => 'hidden-draft',
        ]);

        $archivedCar = Car::factory()->archived()->create([
            'category_id' => $sedans->id,
            'slug' => 'hidden-archived',
        ]);

        $start = CarbonImmutable::now('Asia/Kolkata')->addDays(10)->toDateString();
        $end = CarbonImmutable::now('Asia/Kolkata')->addDays(12)->toDateString();

        $block = AvailabilityBlock::factory()->create([
            'car_id' => $publishedBlocked->id,
            'start_date' => $start,
            'end_date' => $end,
        ]);
        CarReservedDate::query()->create([
            'car_id' => $publishedBlocked->id,
            'reserved_date' => $start,
            'block_id' => $block->id,
        ]);

        // All published only
        $res = $this->getJson('/api/v1/cars');
        $res->assertOk();
        $slugs = collect($res->json('data'))->pluck('slug')->all();
        $this->assertContains('alpha-sedan', $slugs);
        $this->assertContains('beta-sedan', $slugs);
        $this->assertNotContains($draftCar->slug, $slugs);
        $this->assertNotContains($archivedCar->slug, $slugs);

        // Date-filtered hides Beta Sedan
        $filtered = $this->getJson("/api/v1/cars?start_date={$start}&end_date={$end}&occasion=wedding");
        $filtered->assertOk();
        $filteredSlugs = collect($filtered->json('data'))->pluck('slug')->all();
        $this->assertSame(['alpha-sedan'], $filteredSlugs);

        // Draft/archived detail returns 404
        $this->getJson('/api/v1/cars/hidden-draft')->assertStatus(404);
        $this->getJson('/api/v1/cars/hidden-archived')->assertStatus(404);
    }

    public function test_public_cars_list_supports_multiple_comma_separated_categories(): void
    {
        $sedans = Category::factory()->create(['slug' => 'sedans', 'is_active' => true]);
        $suvs = Category::factory()->create(['slug' => 'suvs', 'is_active' => true]);
        $vintage = Category::factory()->create(['slug' => 'vintage', 'is_active' => true]);

        Car::factory()->create(['category_id' => $sedans->id, 'slug' => 'sedan-one', 'status' => CarStatus::Published]);
        Car::factory()->create(['category_id' => $suvs->id, 'slug' => 'suv-one', 'status' => CarStatus::Published]);
        Car::factory()->create(['category_id' => $vintage->id, 'slug' => 'vintage-one', 'status' => CarStatus::Published]);

        $res = $this->getJson('/api/v1/cars?category=sedans,suvs');
        $res->assertOk();
        $slugs = collect($res->json('data'))->pluck('slug')->all();

        $this->assertContains('sedan-one', $slugs);
        $this->assertContains('suv-one', $slugs);
        $this->assertNotContains('vintage-one', $slugs);
    }

    public function test_public_categories_endpoint_hides_categories_with_zero_published_vehicles(): void
    {
        $this->seed([RolesAndPermissionsSeeder::class]);

        $withPublished = Category::factory()->create(['name' => 'Published Sedans', 'slug' => 'published-sedans', 'is_active' => true]);
        $emptyCategory = Category::factory()->create(['name' => 'Empty Category', 'slug' => 'empty-category', 'is_active' => true]);
        $draftOnlyCategory = Category::factory()->create(['name' => 'Draft Only Category', 'slug' => 'draft-only-category', 'is_active' => true]);
        $archivedOnlyCategory = Category::factory()->create(['name' => 'Archived Only Category', 'slug' => 'archived-only-category', 'is_active' => true]);

        Car::factory()->create(['category_id' => $withPublished->id, 'status' => CarStatus::Published]);
        Car::factory()->create(['category_id' => $draftOnlyCategory->id, 'status' => CarStatus::Draft]);
        Car::factory()->create(['category_id' => $archivedOnlyCategory->id, 'status' => CarStatus::Archived, 'archived_at' => now()]);

        $res = $this->getJson('/api/v1/categories')->assertOk();
        $slugs = collect($res->json('data'))->pluck('slug')->all();

        $this->assertContains('published-sedans', $slugs);
        $this->assertNotContains($emptyCategory->slug, $slugs);
        $this->assertNotContains($draftOnlyCategory->slug, $slugs);
        $this->assertNotContains($archivedOnlyCategory->slug, $slugs);

        $publishedItem = collect($res->json('data'))->firstWhere('slug', 'published-sedans');
        $this->assertSame(1, $publishedItem['cars_count'] ?? null);

        // Admin categories endpoint still returns all categories so admin can assign vehicles to them
        $admin = User::factory()->create();
        $admin->assignRole('admin');
        $this->actingAs($admin, 'web');

        $adminSlugs = collect($this->getJson('/api/v1/admin/categories')->assertOk()->json('data'))
            ->pluck('slug')
            ->all();

        $this->assertContains('empty-category', $adminSlugs);
        $this->assertContains('published-sedans', $adminSlugs);
    }

    public function test_public_enquiry_validates_and_normalizes_phone(): void
    {
        $this->postJson('/api/v1/enquiries', [
            'name' => 'A',
            'email' => 'not-an-email',
            'message' => 'short',
        ])->assertStatus(422);

        $this->postJson('/api/v1/enquiries', [
            'name' => 'Priya Sharma',
            'email' => 'priya@example.com',
            'phone' => '9876543210',
            'message' => 'Interested in a wedding sedan for two days next month.',
        ])
            ->assertStatus(201)
            ->assertJsonPath('data.phone', '+919876543210')
            ->assertJsonPath('data.status', 'new');
    }
}
