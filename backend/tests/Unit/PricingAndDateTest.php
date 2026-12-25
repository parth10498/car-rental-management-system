<?php

namespace Tests\Unit;

use App\Models\Car;
use App\Models\CarRate;
use App\Models\Category;
use App\Models\Occasion;
use App\Services\AvailabilityService;
use App\Services\PricingService;
use App\Support\CsvSanitizer;
use App\Support\PhoneNormalizer;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

class PricingAndDateTest extends TestCase
{
    use RefreshDatabase;

    public function test_same_day_and_multi_day_inclusive_quotes(): void
    {
        $category = Category::factory()->create();
        $occasion = Occasion::factory()->create(['slug' => 'wedding']);
        $car = Car::factory()->create([
            'category_id' => $category->id,
            'daily_rate' => '5000.00',
        ]);
        CarRate::query()->create([
            'car_id' => $car->id,
            'occasion_id' => $occasion->id,
            'daily_rate' => '6500.50',
        ]);

        $pricing = app(PricingService::class);
        $day = CarbonImmutable::now('Asia/Kolkata')->addDays(5)->toDateString();
        $dayEnd = CarbonImmutable::now('Asia/Kolkata')->addDays(7)->toDateString();

        // Same-day default rate = 1 day
        $sameDay = $pricing->calculateQuote($car, $day, $day);
        $this->assertSame(1, $sameDay['rental_days']);
        $this->assertSame('5000.00', $sameDay['daily_rate']);
        $this->assertSame('5000.00', $sameDay['total']);
        $this->assertSame('INR', $sameDay['currency']);

        // 3 inclusive days with occasion rate override
        $multiDay = $pricing->calculateQuote($car, $day, $dayEnd, $occasion->id);
        $this->assertSame(3, $multiDay['rental_days']);
        $this->assertSame('6500.50', $multiDay['daily_rate']);
        $this->assertSame('19501.50', $multiDay['subtotal']);
        $this->assertSame('19501.50', $multiDay['total']);
    }

    public function test_past_reversed_and_oversized_dates_fail_validation(): void
    {
        $availability = app(AvailabilityService::class);
        $today = CarbonImmutable::now('Asia/Kolkata');

        // Past date
        try {
            $availability->parseAndValidateDates(
                $today->subDay()->toDateString(),
                $today->addDay()->toDateString()
            );
            $this->fail('Expected ValidationException for past start date.');
        } catch (ValidationException $e) {
            $this->assertArrayHasKey('start_date', $e->errors());
        }

        // Reversed range
        try {
            $availability->parseAndValidateDates(
                $today->addDays(5)->toDateString(),
                $today->addDays(3)->toDateString()
            );
            $this->fail('Expected ValidationException for reversed dates.');
        } catch (ValidationException $e) {
            $this->assertArrayHasKey('end_date', $e->errors());
        }

        // Oversized range (> 30 days)
        try {
            $availability->parseAndValidateDates(
                $today->addDays(1)->toDateString(),
                $today->addDays(35)->toDateString()
            );
            $this->fail('Expected ValidationException for oversized range.');
        } catch (ValidationException $e) {
            $this->assertArrayHasKey('end_date', $e->errors());
        }
    }

    public function test_phone_normalizer_and_csv_sanitizer(): void
    {
        $this->assertSame('+919876543210', PhoneNormalizer::normalize('9876543210'));
        $this->assertSame('+919876543210', PhoneNormalizer::normalize('098765-43210'));
        $this->assertSame('+919876543210', PhoneNormalizer::normalize('+91 98765 43210'));
        $this->assertNull(PhoneNormalizer::normalize('12345'));

        $this->assertSame("'=CMD|'/C calc'!A0", CsvSanitizer::sanitizeCell("=CMD|'/C calc'!A0"));
        $this->assertSame("'+SUM(A1:A2)", CsvSanitizer::sanitizeCell('+SUM(A1:A2)'));
        $this->assertSame("'-1+1", CsvSanitizer::sanitizeCell('-1+1'));
        $this->assertSame("'@evil", CsvSanitizer::sanitizeCell('@evil'));
        $this->assertSame('Safe Name', CsvSanitizer::sanitizeCell('Safe Name'));
    }
}
