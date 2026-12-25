<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('bookings', function (Blueprint $table) {
            $table->decimal('gst_percent_snapshot', 5, 2)->default(0)->after('subtotal');
            $table->decimal('gst_amount', 12, 2)->default(0)->after('gst_percent_snapshot');
        });
    }

    public function down(): void
    {
        Schema::table('bookings', function (Blueprint $table) {
            $table->dropColumn(['gst_percent_snapshot', 'gst_amount']);
        });
    }
};
