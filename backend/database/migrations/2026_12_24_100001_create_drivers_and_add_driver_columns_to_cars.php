<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('drivers', function (Blueprint $table) {
            $table->id();
            $table->string('name', 100);
            $table->string('phone', 25);
            $table->string('license_number', 50)->nullable();
            $table->unsignedTinyInteger('experience_years')->nullable();
            $table->string('languages', 200)->nullable();
            $table->text('notes')->nullable();
            $table->boolean('is_active')->default(true)->index();
            $table->timestamps();
        });

        Schema::table('cars', function (Blueprint $table) {
            $table->boolean('driver_required')->default(true)->after('is_featured');
            $table->foreignId('driver_id')->nullable()->after('driver_required')->constrained('drivers')->restrictOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('cars', function (Blueprint $table) {
            $table->dropConstrainedForeignId('driver_id');
            $table->dropColumn('driver_required');
        });

        Schema::dropIfExists('drivers');
    }
};
