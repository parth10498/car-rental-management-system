<?php

namespace Database\Seeders;

use App\Enums\BookingStatus;
use App\Enums\CarStatus;
use App\Enums\EnquiryStatus;
use App\Enums\FuelType;
use App\Enums\TransmissionType;
use App\Models\Amenity;
use App\Models\AvailabilityBlock;
use App\Models\Booking;
use App\Models\BookingStatusHistory;
use App\Models\Car;
use App\Models\CarImage;
use App\Models\CarRate;
use App\Models\CarReservedDate;
use App\Models\CarTimeSlot;
use App\Models\Category;
use App\Models\Driver;
use App\Models\Enquiry;
use App\Models\Occasion;
use App\Models\TimeSlot;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class FleetAndBookingSeeder extends Seeder
{
    public function run(): void
    {
        $categories = [
            'luxury-sedans' => Category::query()->firstOrCreate(
                ['slug' => 'luxury-sedans'],
                ['name' => 'Luxury Sedans', 'description' => 'Flagship executive sedans with plush rear seating.', 'is_active' => true]
            ),
            'vintage-classics' => Category::query()->firstOrCreate(
                ['slug' => 'vintage-classics'],
                ['name' => 'Vintage Classics', 'description' => 'Restored heritage motorcars for grand wedding entries.', 'is_active' => true]
            ),
            'executive-suvs' => Category::query()->firstOrCreate(
                ['slug' => 'executive-suvs'],
                ['name' => 'Executive SUVs', 'description' => 'Commanding luxury SUVs for VIP convoys and family travel.', 'is_active' => true]
            ),
            'convertibles' => Category::query()->firstOrCreate(
                ['slug' => 'convertibles'],
                ['name' => 'Convertibles', 'description' => 'Open-top grand tourers for engagements and photoshoots.', 'is_active' => true]
            ),
        ];

        $occasions = [
            'wedding' => Occasion::query()->firstOrCreate(
                ['slug' => 'wedding'],
                ['name' => 'Wedding', 'description' => 'Baraat, bridal entry, and wedding day chauffeur service.', 'is_active' => true]
            ),
            'engagement' => Occasion::query()->firstOrCreate(
                ['slug' => 'engagement'],
                ['name' => 'Engagement', 'description' => 'Memorable arrival for ring ceremonies and pre-wedding shoots.', 'is_active' => true]
            ),
            'birthday' => Occasion::query()->firstOrCreate(
                ['slug' => 'birthday'],
                ['name' => 'Birthday', 'description' => 'Surprise luxury rides and milestone birthday celebrations.', 'is_active' => true]
            ),
            'corporate-event' => Occasion::query()->firstOrCreate(
                ['slug' => 'corporate-event'],
                ['name' => 'Corporate Event', 'description' => 'Executive transport for summits, VIP guests, and galas.', 'is_active' => true]
            ),
            'vip-transfer' => Occasion::query()->firstOrCreate(
                ['slug' => 'vip-transfer'],
                ['name' => 'VIP Transfer', 'description' => 'Point-to-point airport and hotel luxury transfers.', 'is_active' => true]
            ),
        ];

        $amenityNames = [
            'Chauffeur Driven',
            'Floral Ribbon Ready',
            'Dual-Zone Climate Control',
            'Leather Upholstery',
            'Panoramic Sunroof',
            'Premium Sound System',
            'Bottled Water & Tissues',
            'Red Carpet Welcome',
        ];

        $amenities = collect($amenityNames)->mapWithKeys(fn (string $name) => [
            $name => Amenity::query()->firstOrCreate(['name' => $name]),
        ]);

        $timeSlots = collect([
            ['hours' => 3, 'name' => '3 Hours', 'slug' => '3-hours', 'sort_order' => 1],
            ['hours' => 6, 'name' => '6 Hours', 'slug' => '6-hours', 'sort_order' => 2],
            ['hours' => 12, 'name' => '12 Hours', 'slug' => '12-hours', 'sort_order' => 3],
            ['hours' => 24, 'name' => '24 Hours', 'slug' => '24-hours', 'sort_order' => 4],
        ])->mapWithKeys(fn (array $slot) => [
            $slot['hours'] => TimeSlot::query()->firstOrCreate(
                ['hours' => $slot['hours']],
                [
                    'name' => $slot['name'],
                    'slug' => $slot['slug'],
                    'is_active' => true,
                    'sort_order' => $slot['sort_order'],
                ]
            ),
        ]);

        $drivers = [
            'rajesh' => Driver::query()->firstOrCreate(
                ['phone' => '+919825011101'],
                [
                    'name' => 'Rajesh Chauhan',
                    'license_number' => 'GJ05-20160045123',
                    'experience_years' => 12,
                    'languages' => 'English, Hindi, Gujarati',
                    'notes' => 'Senior wedding & VIP protocol chauffeur.',
                    'is_active' => true,
                ]
            ),
            'vikram' => Driver::query()->firstOrCreate(
                ['phone' => '+919825011102'],
                [
                    'name' => 'Vikram Gohil',
                    'license_number' => 'GJ05-20180078910',
                    'experience_years' => 9,
                    'languages' => 'Hindi, Gujarati, English',
                    'notes' => 'Specialist in vintage & heritage vehicles.',
                    'is_active' => true,
                ]
            ),
            'suresh' => Driver::query()->firstOrCreate(
                ['phone' => '+919825011103'],
                [
                    'name' => 'Suresh Parmar',
                    'license_number' => 'GJ05-20190033214',
                    'experience_years' => 7,
                    'languages' => 'English, Hindi',
                    'notes' => 'Corporate & executive SUV chauffeur.',
                    'is_active' => true,
                ]
            ),
        ];

        $driverMap = [
            'rolls-royce-ghost-extended' => ['required' => true, 'driver' => $drivers['rajesh']->id],
            'mercedes-benz-s-class-s450' => ['required' => true, 'driver' => $drivers['rajesh']->id],
            'vintage-1962-austin-princess' => ['required' => true, 'driver' => $drivers['vikram']->id],
            'range-rover-autobiography-lwb' => ['required' => true, 'driver' => $drivers['suresh']->id],
            'bmw-z4-m40i-roadster' => ['required' => false, 'driver' => null],
            'audi-a6-technology-edition' => ['required' => true, 'driver' => $drivers['suresh']->id],
            'jaguar-xj-l-portfolio-draft' => ['required' => true, 'driver' => $drivers['vikram']->id],
        ];

        $carsSpec = [
            [
                'slug' => 'rolls-royce-ghost-extended',
                'category' => 'luxury-sedans',
                'name' => 'Rolls-Royce Ghost Extended',
                'make' => 'Rolls-Royce',
                'model' => 'Ghost Extended',
                'year' => 2024,
                'seats' => 4,
                'transmission' => TransmissionType::Automatic,
                'fuel_type' => FuelType::Petrol,
                'color' => 'English White',
                'daily_rate' => '65000.00',
                'status' => CarStatus::Published,
                'is_featured' => true,
                'description' => 'Whisper-quiet V12 luxury sedan with rear lounge seating, starlight headliner, and uniformed chauffeur service for royal wedding entries.',
                'occasions' => ['wedding' => '72000.00', 'engagement' => '68000.00', 'vip-transfer' => null],
                'amenities' => ['Chauffeur Driven', 'Floral Ribbon Ready', 'Dual-Zone Climate Control', 'Leather Upholstery', 'Premium Sound System', 'Bottled Water & Tissues', 'Red Carpet Welcome'],
                'palette' => [28, 25, 23, 212, 175, 55],
            ],
            [
                'slug' => 'mercedes-benz-s-class-s450',
                'category' => 'luxury-sedans',
                'name' => 'Mercedes-Benz S-Class S450',
                'make' => 'Mercedes-Benz',
                'model' => 'S450 4MATIC',
                'year' => 2025,
                'seats' => 4,
                'transmission' => TransmissionType::Automatic,
                'fuel_type' => FuelType::Hybrid,
                'color' => 'Obsidian Black',
                'daily_rate' => '24000.00',
                'status' => CarStatus::Published,
                'is_featured' => true,
                'description' => 'Executive flagship sedan offering reclining rear seats, Burmester 3D audio, and effortless highway composure.',
                'occasions' => ['wedding' => '28000.00', 'corporate-event' => '24000.00', 'vip-transfer' => '22000.00'],
                'amenities' => ['Chauffeur Driven', 'Dual-Zone Climate Control', 'Leather Upholstery', 'Panoramic Sunroof', 'Premium Sound System', 'Bottled Water & Tissues'],
                'palette' => [20, 24, 33, 190, 155, 80],
            ],
            [
                'slug' => 'vintage-1962-austin-princess',
                'category' => 'vintage-classics',
                'name' => '1962 Austin Princess Heritage',
                'make' => 'Austin',
                'model' => 'Princess Vanden Plas',
                'year' => 1962,
                'seats' => 5,
                'transmission' => TransmissionType::Manual,
                'fuel_type' => FuelType::Petrol,
                'color' => 'Ivory & Burgundy',
                'daily_rate' => '32000.00',
                'status' => CarStatus::Published,
                'is_featured' => true,
                'description' => 'Immaculately restored British classic limousine prized for timeless wedding processions and heirloom photography.',
                'occasions' => ['wedding' => '36000.00', 'engagement' => '33000.00', 'birthday' => '30000.00'],
                'amenities' => ['Chauffeur Driven', 'Floral Ribbon Ready', 'Leather Upholstery', 'Red Carpet Welcome'],
                'palette' => [92, 24, 32, 232, 200, 145],
            ],
            [
                'slug' => 'range-rover-autobiography-lwb',
                'category' => 'executive-suvs',
                'name' => 'Range Rover Autobiography LWB',
                'make' => 'Land Rover',
                'model' => 'Range Rover LWB',
                'year' => 2025,
                'seats' => 5,
                'transmission' => TransmissionType::Automatic,
                'fuel_type' => FuelType::Diesel,
                'color' => 'Santorini Black',
                'daily_rate' => '34000.00',
                'status' => CarStatus::Published,
                'is_featured' => true,
                'description' => 'Commanding long-wheelbase luxury SUV ideal for groom entries, VIP family delegations, and destination celebrations.',
                'occasions' => ['wedding' => '38000.00', 'corporate-event' => null, 'vip-transfer' => null],
                'amenities' => ['Chauffeur Driven', 'Floral Ribbon Ready', 'Dual-Zone Climate Control', 'Leather Upholstery', 'Panoramic Sunroof', 'Bottled Water & Tissues'],
                'palette' => [30, 41, 35, 180, 165, 110],
            ],
            [
                'slug' => 'bmw-z4-m40i-roadster',
                'category' => 'convertibles',
                'name' => 'BMW Z4 M40i Roadster',
                'make' => 'BMW',
                'model' => 'Z4 M40i',
                'year' => 2024,
                'seats' => 2,
                'transmission' => TransmissionType::Automatic,
                'fuel_type' => FuelType::Petrol,
                'color' => 'Thundernight Metallic',
                'daily_rate' => '22000.00',
                'status' => CarStatus::Published,
                'is_featured' => false,
                'description' => 'Sleek open-top two-seater designed for couple exits, engagement photoshoots, and birthday surprises.',
                'occasions' => ['engagement' => '24000.00', 'birthday' => '22000.00', 'wedding' => '25000.00'],
                'amenities' => ['Floral Ribbon Ready', 'Dual-Zone Climate Control', 'Leather Upholstery', 'Premium Sound System'],
                'palette' => [54, 34, 70, 224, 180, 102],
            ],
            [
                'slug' => 'audi-a6-technology-edition',
                'category' => 'luxury-sedans',
                'name' => 'Audi A6 Technology Edition',
                'make' => 'Audi',
                'model' => 'A6 45 TFSI',
                'year' => 2024,
                'seats' => 5,
                'transmission' => TransmissionType::Automatic,
                'fuel_type' => FuelType::Petrol,
                'color' => 'Glacier White',
                'daily_rate' => '12500.00',
                'status' => CarStatus::Published,
                'is_featured' => false,
                'description' => 'Refined executive sedan balancing understated elegance and comfort for corporate delegations and family guests.',
                'occasions' => ['corporate-event' => '12500.00', 'birthday' => '13500.00', 'vip-transfer' => '11500.00', 'wedding' => '14500.00'],
                'amenities' => ['Chauffeur Driven', 'Dual-Zone Climate Control', 'Leather Upholstery', 'Panoramic Sunroof', 'Bottled Water & Tissues'],
                'palette' => [45, 55, 72, 210, 215, 224],
            ],
            [
                'slug' => 'jaguar-xj-l-portfolio-draft',
                'category' => 'luxury-sedans',
                'name' => 'Jaguar XJ L Portfolio',
                'make' => 'Jaguar',
                'model' => 'XJ L',
                'year' => 2021,
                'seats' => 4,
                'transmission' => TransmissionType::Automatic,
                'fuel_type' => FuelType::Diesel,
                'color' => 'British Racing Green',
                'daily_rate' => '18000.00',
                'status' => CarStatus::Draft,
                'is_featured' => false,
                'description' => 'Draft fleet entry currently undergoing seasonal detailing.',
                'occasions' => ['wedding' => '20000.00'],
                'amenities' => ['Chauffeur Driven', 'Leather Upholstery'],
                'palette' => [18, 56, 40, 198, 172, 92],
            ],
        ];

        $seededCars = [];

        foreach ($carsSpec as $spec) {
            $driverCfg = $driverMap[$spec['slug']] ?? ['required' => true, 'driver' => $drivers['rajesh']->id];

            $car = Car::query()->firstOrCreate(
                ['slug' => $spec['slug']],
                [
                    'category_id' => $categories[$spec['category']]->id,
                    'name' => $spec['name'],
                    'make' => $spec['make'],
                    'model' => $spec['model'],
                    'year' => $spec['year'],
                    'seats' => $spec['seats'],
                    'transmission' => $spec['transmission'],
                    'fuel_type' => $spec['fuel_type'],
                    'color' => $spec['color'],
                    'description' => $spec['description'],
                    'daily_rate' => $spec['daily_rate'],
                    'status' => $spec['status'],
                    'is_featured' => $spec['is_featured'],
                    'driver_required' => $driverCfg['required'],
                    'driver_id' => $driverCfg['driver'],
                ]
            );

            if ($car->driver_id === null && $driverCfg['required']) {
                $car->update([
                    'driver_required' => true,
                    'driver_id' => $driverCfg['driver'],
                ]);
            } elseif (! $driverCfg['required'] && $car->driver_required) {
                $car->update([
                    'driver_required' => false,
                    'driver_id' => null,
                ]);
            }

            $occasionIds = [];
            foreach ($spec['occasions'] as $occSlug => $overrideRate) {
                $occ = $occasions[$occSlug];
                $occasionIds[] = $occ->id;
                if ($overrideRate !== null) {
                    CarRate::query()->updateOrCreate(
                        ['car_id' => $car->id, 'occasion_id' => $occ->id],
                        ['daily_rate' => $overrideRate]
                    );
                }
            }
            $car->occasions()->sync($occasionIds);

            $amenityIds = collect($spec['amenities'])->map(fn ($n) => $amenities[$n]->id)->all();
            $car->amenities()->sync($amenityIds);

            $baseRate = (float) $car->daily_rate;
            foreach ($timeSlots as $hours => $slot) {
                $ratio = match ($hours) {
                    3 => 0.30,
                    6 => 0.50,
                    12 => 0.75,
                    default => 1.00,
                };
                CarTimeSlot::query()->firstOrCreate(
                    ['car_id' => $car->id, 'time_slot_id' => $slot->id],
                    ['rate' => number_format(round($baseRate * $ratio, -2), 2, '.', '')]
                );
            }

            if ($car->images()->count() === 0) {
                $this->generateSeedImagesForCar($car, $spec['palette']);
            }

            $seededCars[$spec['slug']] = $car;
        }

        $admin = User::query()->first();
        $today = CarbonImmutable::now('Asia/Kolkata')->startOfDay();

        // 1. Confirmed booking in upcoming week (with car_reserved_dates)
        if (Booking::query()->count() === 0) {
            $sClass = $seededCars['mercedes-benz-s-class-s450'];
            $confirmedStart = $today->addDays(4);
            $confirmedEnd = $today->addDays(6);

            $confirmed = Booking::query()->create([
                'reference' => 'CB-SEED1001',
                'car_id' => $sClass->id,
                'occasion_id' => $occasions['wedding']->id,
                'customer_name' => 'Aarav Patel (Demo)',
                'email' => 'aarav.demo@example.com',
                'phone' => '+919876500001',
                'start_date' => $confirmedStart->toDateString(),
                'end_date' => $confirmedEnd->toDateString(),
                'pickup_address' => 'Taj Gateway Hotel, Athwa Lines, Surat',
                'dropoff_address' => 'La Victoria Banquet, Vesu, Surat',
                'notes' => 'White ribbon floral arrangement requested.',
                'status' => BookingStatus::Confirmed,
                'daily_rate_snapshot' => '28000.00',
                'rental_days' => 3,
                'subtotal' => '84000.00',
                'fees' => '0.00',
                'discount' => '0.00',
                'total' => '84000.00',
                'currency' => 'INR',
                'confirmed_at' => now(),
                'idempotency_key' => (string) Str::uuid(),
                'request_hash' => hash('sha256', 'seed-confirmed-1'),
            ]);

            BookingStatusHistory::query()->create([
                'booking_id' => $confirmed->id,
                'from_status' => null,
                'to_status' => BookingStatus::Pending,
                'changed_by' => null,
                'reason' => 'Guest booking submitted',
                'created_at' => now()->subDay(),
            ]);
            BookingStatusHistory::query()->create([
                'booking_id' => $confirmed->id,
                'from_status' => BookingStatus::Pending,
                'to_status' => BookingStatus::Confirmed,
                'changed_by' => $admin?->id,
                'reason' => 'Confirmed by dispatch',
                'created_at' => now(),
            ]);

            for ($d = $confirmedStart; $d->lte($confirmedEnd); $d = $d->addDay()) {
                CarReservedDate::query()->create([
                    'car_id' => $sClass->id,
                    'reserved_date' => $d->toDateString(),
                    'booking_id' => $confirmed->id,
                    'block_id' => null,
                ]);
            }

            // 2. Pending booking request (does NOT reserve inventory)
            $ghost = $seededCars['rolls-royce-ghost-extended'];
            $pendingStart = $today->addDays(10);
            $pendingEnd = $today->addDays(11);

            $pending = Booking::query()->create([
                'reference' => 'CB-SEED1002',
                'car_id' => $ghost->id,
                'occasion_id' => $occasions['engagement']->id,
                'customer_name' => 'Meera Desai (Demo)',
                'email' => 'meera.demo@example.com',
                'phone' => '+919876500002',
                'start_date' => $pendingStart->toDateString(),
                'end_date' => $pendingEnd->toDateString(),
                'pickup_address' => 'Courtyard by Marriott, Surat',
                'dropoff_address' => 'Courtyard by Marriott, Surat',
                'notes' => 'Evening engagement arrival at 6 PM.',
                'status' => BookingStatus::Pending,
                'daily_rate_snapshot' => '68000.00',
                'rental_days' => 2,
                'subtotal' => '136000.00',
                'fees' => '0.00',
                'discount' => '0.00',
                'total' => '136000.00',
                'currency' => 'INR',
                'confirmed_at' => null,
                'idempotency_key' => (string) Str::uuid(),
                'request_hash' => hash('sha256', 'seed-pending-1'),
            ]);

            BookingStatusHistory::query()->create([
                'booking_id' => $pending->id,
                'from_status' => null,
                'to_status' => BookingStatus::Pending,
                'changed_by' => null,
                'reason' => 'Guest booking submitted',
                'created_at' => now(),
            ]);

            // 3. Maintenance block
            $austin = $seededCars['vintage-1962-austin-princess'];
            $blockStart = $today->addDays(7);
            $blockEnd = $today->addDays(8);

            $block = AvailabilityBlock::query()->create([
                'car_id' => $austin->id,
                'start_date' => $blockStart->toDateString(),
                'end_date' => $blockEnd->toDateString(),
                'reason' => 'Scheduled polish and brake inspection',
                'created_by' => $admin?->id,
            ]);

            for ($d = $blockStart; $d->lte($blockEnd); $d = $d->addDay()) {
                CarReservedDate::query()->create([
                    'car_id' => $austin->id,
                    'reserved_date' => $d->toDateString(),
                    'booking_id' => null,
                    'block_id' => $block->id,
                ]);
            }
        }

        // 4. Seeded hourly 3-hour confirmed booking so busy-window UI is visible immediately
        if (! Booking::query()->where('reference', 'CB-SEED1003')->exists() && isset($seededCars['rolls-royce-ghost-extended'])) {
            $ghost = $seededCars['rolls-royce-ghost-extended'];
            $slot3 = $timeSlots[3];
            $slotDate = $today->addDays(2);
            $slotStartLocal = CarbonImmutable::createFromFormat('Y-m-d H:i', $slotDate->toDateString().' 10:00', 'Asia/Kolkata');
            $slotEndLocal = $slotStartLocal->addHours(3);

            $hourly = Booking::query()->create([
                'reference' => 'CB-SEED1003',
                'car_id' => $ghost->id,
                'occasion_id' => $occasions['wedding']->id,
                'time_slot_id' => $slot3->id,
                'slot_name_snapshot' => $slot3->name,
                'slot_hours_snapshot' => $slot3->hours,
                'customer_name' => 'Vivaan Mehta (Demo)',
                'email' => 'vivaan.demo@example.com',
                'phone' => '+919876500004',
                'start_date' => $slotDate->toDateString(),
                'end_date' => $slotDate->toDateString(),
                'pickup_time' => '10:00',
                'end_time' => '13:00',
                'start_at' => $slotStartLocal->utc(),
                'end_at' => $slotEndLocal->utc(),
                'pickup_address' => '14 Dumas Road, Piplod, Surat',
                'dropoff_address' => '14 Dumas Road, Piplod, Surat',
                'notes' => 'Morning wedding Baraat 3-hour entry.',
                'status' => BookingStatus::Confirmed,
                'daily_rate_snapshot' => '19500.00',
                'rental_days' => 1,
                'subtotal' => '19500.00',
                'fees' => '0.00',
                'discount' => '0.00',
                'total' => '19500.00',
                'currency' => 'INR',
                'confirmed_at' => now(),
                'idempotency_key' => (string) Str::uuid(),
                'request_hash' => hash('sha256', 'seed-hourly-1003'),
            ]);

            BookingStatusHistory::query()->create([
                'booking_id' => $hourly->id,
                'from_status' => BookingStatus::Pending,
                'to_status' => BookingStatus::Confirmed,
                'changed_by' => $admin?->id,
                'reason' => 'Confirmed morning wedding slot',
                'created_at' => now(),
            ]);
        }

        if (Enquiry::query()->count() === 0) {
            Enquiry::query()->create([
                'name' => 'Rohan Shah (Demo)',
                'email' => 'rohan.demo@example.com',
                'phone' => '+919876500003',
                'message' => 'Looking for two matching luxury sedans for a corporate summit next month.',
                'status' => EnquiryStatus::New,
            ]);
        }
    }

    private function generateSeedImagesForCar(Car $car, array $palette): void
    {
        $disk = Storage::disk(config('booking.media_disk', 'public'));
        [$bgR, $bgG, $bgB, $acR, $acG, $acB] = $palette;

        $views = [
            ['label' => 'Exterior Three-Quarter View', 'primary' => true, 'order' => 0],
            ['label' => 'Cabin & Rear Lounge View', 'primary' => false, 'order' => 1],
        ];

        foreach ($views as $index => $view) {
            $slugPart = Str::random(12);
            $path = "cars/{$car->id}/{$slugPart}.jpg";
            $thumbPath = "cars/{$car->id}/thumbs/{$slugPart}.jpg";

            $jpegFull = $this->renderGdJpeg(1200, 750, $bgR, $bgG, $bgB, $acR, $acG, $acB, $car->name, $view['label'], $index);
            $jpegThumb = $this->renderGdJpeg(480, 300, $bgR, $bgG, $bgB, $acR, $acG, $acB, $car->name, $view['label'], $index);

            $disk->put($path, $jpegFull);
            $disk->put($thumbPath, $jpegThumb);

            CarImage::query()->create([
                'car_id' => $car->id,
                'path' => $path,
                'thumbnail_path' => $thumbPath,
                'alt_text' => "{$car->name} - {$view['label']}",
                'sort_order' => $view['order'],
                'is_primary' => $view['primary'],
            ]);
        }
    }

    private function renderGdJpeg(
        int $w,
        int $h,
        int $bgR,
        int $bgG,
        int $bgB,
        int $acR,
        int $acG,
        int $acB,
        string $title,
        string $subtitle,
        int $variant
    ): string {
        $img = imagecreatetruecolor($w, $h);
        $bg = imagecolorallocate($img, $bgR, $bgG, $bgB);
        $bg2 = imagecolorallocate($img, max(0, $bgR - 10), max(0, $bgG - 10), max(0, $bgB - 10));
        $accent = imagecolorallocate($img, $acR, $acG, $acB);
        $white = imagecolorallocate($img, 248, 246, 240);
        $muted = imagecolorallocate($img, 200, 195, 185);

        imagefilledrectangle($img, 0, 0, $w, $h, $bg);
        imagefilledrectangle($img, 0, (int) ($h * 0.68), $w, $h, $bg2);

        // Stylized silhouette accent bar & wheel arcs
        $carX1 = (int) ($w * 0.16);
        $carX2 = (int) ($w * 0.84);
        $carY = (int) ($h * ($variant === 0 ? 0.56 : 0.52));
        imagefilledrectangle($img, $carX1, $carY, $carX2, $carY + (int) ($h * 0.08), $accent);
        imagefilledellipse($img, (int) ($w * 0.30), $carY + (int) ($h * 0.08), (int) ($w * 0.11), (int) ($w * 0.11), $bg);
        imagefilledellipse($img, (int) ($w * 0.70), $carY + (int) ($h * 0.08), (int) ($w * 0.11), (int) ($w * 0.11), $bg);
        imageellipse($img, (int) ($w * 0.30), $carY + (int) ($h * 0.08), (int) ($w * 0.09), (int) ($w * 0.09), $accent);
        imageellipse($img, (int) ($w * 0.70), $carY + (int) ($h * 0.08), (int) ($w * 0.09), (int) ($w * 0.09), $accent);

        imagestring($img, 5, (int) ($w * 0.07), (int) ($h * 0.12), strtoupper($title), $white);
        imagestring($img, 4, (int) ($w * 0.07), (int) ($h * 0.19), $subtitle, $muted);
        imagestring($img, 3, (int) ($w * 0.07), (int) ($h * 0.86), 'ROYALDRIVE RENTALS', $accent);

        ob_start();
        imagejpeg($img, null, 85);
        $data = ob_get_clean();
        imagedestroy($img);

        return $data ?: '';
    }
}
