<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('bookings', function (Blueprint $table) {
            $table->string('pickup_time', 5)->nullable()->after('end_date');
            $table->string('end_time', 5)->nullable()->after('pickup_time');
            $table->dateTime('start_at')->nullable()->after('end_time');
            $table->dateTime('end_at')->nullable()->after('start_at');

            $table->index(['car_id', 'status', 'start_at', 'end_at'], 'bookings_car_status_window_idx');
        });
    }

    public function down(): void
    {
        Schema::table('bookings', function (Blueprint $table) {
            $table->dropIndex('bookings_car_status_window_idx');
            $table->dropColumn(['pickup_time', 'end_time', 'start_at', 'end_at']);
        });
    }
};
