<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('drivers', function (Blueprint $table) {
            $table->string('license_document_path', 255)->nullable()->after('license_number');
            $table->string('aadhaar_document_path', 255)->nullable()->after('license_document_path');
        });

        Schema::table('bookings', function (Blueprint $table) {
            $table->string('aadhaar_document_path', 255)->nullable()->after('pickup_map_url');
            $table->string('driving_license_document_path', 255)->nullable()->after('aadhaar_document_path');
        });
    }

    public function down(): void
    {
        Schema::table('drivers', function (Blueprint $table) {
            $table->dropColumn(['license_document_path', 'aadhaar_document_path']);
        });

        Schema::table('bookings', function (Blueprint $table) {
            $table->dropColumn(['aadhaar_document_path', 'driving_license_document_path']);
        });
    }
};
