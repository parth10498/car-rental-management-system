<?php

namespace Tests\Feature;

use App\Enums\BookingStatus;
use App\Models\Booking;
use App\Models\Car;
use App\Models\CarReservedDate;
use App\Models\Category;
use App\Models\Occasion;
use App\Models\User;
use Carbon\CarbonImmutable;
use Database\Seeders\RolesAndPermissionsSeeder;
use Database\Seeders\SettingsSeeder;
use Illuminate\Foundation\Testing\DatabaseTruncation;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Tests\TestCase;

class MySqlConcurrencyTest extends TestCase
{
    use DatabaseTruncation;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([RolesAndPermissionsSeeder::class, SettingsSeeder::class]);
    }

    public function test_two_simultaneous_confirmations_allow_exactly_one_winner_on_mysql(): void
    {
        Mail::fake();

        $category = Category::factory()->create();
        $occasion = Occasion::factory()->create(['is_active' => true]);
        $car = Car::factory()->create(['category_id' => $category->id]);
        $car->occasions()->attach($occasion->id);

        $admin = User::factory()->create();
        $admin->assignRole('admin');

        $start = CarbonImmutable::now('Asia/Kolkata')->addDays(20)->toDateString();
        $end = CarbonImmutable::now('Asia/Kolkata')->addDays(22)->toDateString();

        $b1 = Booking::factory()->create([
            'car_id' => $car->id,
            'occasion_id' => $occasion->id,
            'start_date' => $start,
            'end_date' => $end,
            'status' => BookingStatus::Pending,
            'idempotency_key' => (string) Str::uuid(),
        ]);

        $b2 = Booking::factory()->create([
            'car_id' => $car->id,
            'occasion_id' => $occasion->id,
            'start_date' => $start,
            'end_date' => $end,
            'status' => BookingStatus::Pending,
            'idempotency_key' => (string) Str::uuid(),
        ]);

        $results = $this->runParallelPhp([
            $this->confirmScript($b1->id, $admin->id),
            $this->confirmScript($b2->id, $admin->id),
        ]);

        $statuses = array_map(fn ($r) => trim($r['stdout']), $results);
        sort($statuses);

        $this->assertSame(['CONFLICT:DATE_CONFLICT', 'OK'], $statuses);
        $this->assertSame(3, CarReservedDate::query()->where('car_id', $car->id)->count());
        $this->assertSame(1, Booking::query()->whereIn('id', [$b1->id, $b2->id])->where('status', 'confirmed')->count());
    }

    public function test_simultaneous_block_and_confirmation_race_allows_exactly_one_winner_on_mysql(): void
    {
        Mail::fake();

        $category = Category::factory()->create();
        $occasion = Occasion::factory()->create(['is_active' => true]);
        $car = Car::factory()->create(['category_id' => $category->id]);
        $car->occasions()->attach($occasion->id);

        $admin = User::factory()->create();
        $admin->assignRole('admin');

        $start = CarbonImmutable::now('Asia/Kolkata')->addDays(25)->toDateString();
        $end = CarbonImmutable::now('Asia/Kolkata')->addDays(26)->toDateString();

        $booking = Booking::factory()->create([
            'car_id' => $car->id,
            'occasion_id' => $occasion->id,
            'start_date' => $start,
            'end_date' => $end,
            'status' => BookingStatus::Pending,
            'idempotency_key' => (string) Str::uuid(),
        ]);

        $results = $this->runParallelPhp([
            $this->confirmScript($booking->id, $admin->id),
            $this->blockScript($car->id, $admin->id, $start, $end),
        ]);

        $statuses = array_map(fn ($r) => trim($r['stdout']), $results);
        sort($statuses);

        $this->assertSame(['CONFLICT:DATE_CONFLICT', 'OK'], $statuses);
        $this->assertSame(2, CarReservedDate::query()->where('car_id', $car->id)->count());
    }

    private function confirmScript(int $bookingId, int $adminId): string
    {
        $base = var_export(base_path(), true);

        return <<<PHP
<?php
require {$base} . '/vendor/autoload.php';
\$app = require {$base} . '/bootstrap/app.php';
\$app->make(Illuminate\\Contracts\\Console\\Kernel::class)->bootstrap();
\$service = \$app->make(App\\Services\\BookingService::class);
\$booking = App\\Models\\Booking::findOrFail({$bookingId});
\$actor = App\\Models\\User::findOrFail({$adminId});
try {
    \$service->confirm(\$booking, \$actor, 'Concurrent test');
    echo "OK";
} catch (App\\Exceptions\\DomainConflictException \$e) {
    echo "CONFLICT:" . \$e->errorCode;
}
PHP;
    }

    private function blockScript(int $carId, int $adminId, string $start, string $end): string
    {
        $base = var_export(base_path(), true);

        return <<<PHP
<?php
require {$base} . '/vendor/autoload.php';
\$app = require {$base} . '/bootstrap/app.php';
\$app->make(Illuminate\\Contracts\\Console\\Kernel::class)->bootstrap();
\$service = \$app->make(App\\Services\\BookingService::class);
\$actor = App\\Models\\User::findOrFail({$adminId});
try {
    \$service->createBlock([
        'car_id' => {$carId},
        'start_date' => '{$start}',
        'end_date' => '{$end}',
        'reason' => 'Concurrent maintenance block',
    ], \$actor);
    echo "OK";
} catch (App\\Exceptions\\DomainConflictException \$e) {
    echo "CONFLICT:" . \$e->errorCode;
}
PHP;
    }

    /**
     * @param  list<string>  $scripts
     * @return list<array{stdout: string, stderr: string, exit: int}>
     */
    private function runParallelPhp(array $scripts): array
    {
        $procs = [];
        $tmpFiles = [];

        foreach ($scripts as $code) {
            $tmpFile = tempnam(sys_get_temp_dir(), 'cb_race_').'.php';
            file_put_contents($tmpFile, $code);
            $tmpFiles[] = $tmpFile;

            $descriptors = [
                0 => ['pipe', 'r'],
                1 => ['pipe', 'w'],
                2 => ['pipe', 'w'],
            ];
            $cmd = escapeshellarg(PHP_BINARY).' '.escapeshellarg($tmpFile);
            $proc = proc_open($cmd, $descriptors, $pipes, base_path());
            $this->assertIsResource($proc);
            fclose($pipes[0]);
            $procs[] = ['proc' => $proc, 'pipes' => $pipes];
        }

        $results = [];
        foreach ($procs as $item) {
            $stdout = stream_get_contents($item['pipes'][1]) ?: '';
            $stderr = stream_get_contents($item['pipes'][2]) ?: '';
            fclose($item['pipes'][1]);
            fclose($item['pipes'][2]);
            $exit = proc_close($item['proc']);
            $results[] = ['stdout' => $stdout, 'stderr' => $stderr, 'exit' => $exit];
        }

        foreach ($tmpFiles as $tmpFile) {
            @unlink($tmpFile);
        }

        return $results;
    }
}
