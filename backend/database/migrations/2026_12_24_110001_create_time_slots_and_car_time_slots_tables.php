<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('time_slots', function (Blueprint $table) {
            $table->id();
            $table->string('name', 80);
            $table->unsignedSmallInteger('hours')->unique();
            $table->string('slug', 100)->unique();
            $table->boolean('is_active')->default(true)->index();
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->timestamps();
        });

        Schema::create('car_time_slots', function (Blueprint $table) {
            $table->id();
            $table->foreignId('car_id')->constrained('cars')->cascadeOnDelete();
            $table->foreignId('time_slot_id')->constrained('time_slots')->restrictOnDelete();
            $table->decimal('rate', 12, 2)->nullable();
            $table->timestamps();

            $table->unique(['car_id', 'time_slot_id']);
        });

        Schema::table('bookings', function (Blueprint $table) {
            $table->foreignId('time_slot_id')
                ->nullable()
                ->after('occasion_id')
                ->constrained('time_slots')
                ->restrictOnDelete();
            $table->string('slot_name_snapshot', 80)->nullable()->after('time_slot_id');
            $table->unsignedSmallInteger('slot_hours_snapshot')->nullable()->after('slot_name_snapshot');
        });
    }

    public function down(): void
    {
        Schema::table('bookings', function (Blueprint $table) {
            $table->dropConstrainedForeignId('time_slot_id');
            $table->dropColumn(['slot_name_snapshot', 'slot_hours_snapshot']);
        });

        Schema::dropIfExists('car_time_slots');
        Schema::dropIfExists('time_slots');
    }
};
