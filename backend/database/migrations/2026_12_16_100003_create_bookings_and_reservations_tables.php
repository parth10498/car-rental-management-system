<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('bookings', function (Blueprint $table) {
            $table->id();
            $table->string('reference', 32)->unique();
            $table->foreignId('car_id')->constrained('cars')->restrictOnDelete();
            $table->foreignId('occasion_id')->nullable()->constrained('occasions')->restrictOnDelete();
            $table->string('customer_name', 100);
            $table->string('email', 254)->index();
            $table->string('phone', 25);
            $table->date('start_date');
            $table->date('end_date');
            $table->string('pickup_address', 500);
            $table->string('dropoff_address', 500)->nullable();
            $table->text('notes')->nullable();
            $table->string('status', 30)->default('pending');
            $table->decimal('daily_rate_snapshot', 12, 2);
            $table->unsignedInteger('rental_days');
            $table->decimal('subtotal', 12, 2);
            $table->decimal('fees', 12, 2)->default(0);
            $table->decimal('discount', 12, 2)->default(0);
            $table->decimal('total', 12, 2);
            $table->char('currency', 3)->default('INR');
            $table->timestamp('confirmed_at')->nullable();
            $table->string('idempotency_key', 100)->unique();
            $table->char('request_hash', 64);
            $table->timestamps();

            $table->index(['car_id', 'status', 'start_date', 'end_date']);
            $table->index(['status', 'start_date']);
        });

        Schema::create('booking_status_histories', function (Blueprint $table) {
            $table->id();
            $table->foreignId('booking_id')->constrained('bookings')->cascadeOnDelete();
            $table->string('from_status', 30)->nullable();
            $table->string('to_status', 30);
            $table->foreignId('changed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->text('reason')->nullable();
            $table->timestamp('created_at')->useCurrent();

            $table->index(['booking_id', 'created_at']);
        });

        Schema::create('availability_blocks', function (Blueprint $table) {
            $table->id();
            $table->foreignId('car_id')->constrained('cars')->restrictOnDelete();
            $table->date('start_date');
            $table->date('end_date');
            $table->string('reason', 500);
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['car_id', 'start_date', 'end_date']);
        });

        Schema::create('car_reserved_dates', function (Blueprint $table) {
            $table->id();
            $table->foreignId('car_id')->constrained('cars')->restrictOnDelete();
            $table->date('reserved_date');
            $table->foreignId('booking_id')->nullable()->constrained('bookings')->cascadeOnDelete();
            $table->foreignId('block_id')->nullable()->constrained('availability_blocks')->cascadeOnDelete();
            $table->timestamp('created_at')->useCurrent();

            $table->unique(['car_id', 'reserved_date']);
            $table->index(['booking_id']);
            $table->index(['block_id']);
        });

        if (DB::getDriverName() === 'mysql') {
            DB::statement(
                'ALTER TABLE car_reserved_dates ADD CONSTRAINT chk_reserved_date_single_owner CHECK ((booking_id IS NOT NULL AND block_id IS NULL) OR (booking_id IS NULL AND block_id IS NOT NULL))'
            );
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('car_reserved_dates');
        Schema::dropIfExists('availability_blocks');
        Schema::dropIfExists('booking_status_histories');
        Schema::dropIfExists('bookings');
    }
};
