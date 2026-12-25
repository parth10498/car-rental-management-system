<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('cars', function (Blueprint $table) {
            $table->id();
            $table->foreignId('category_id')->constrained('categories')->restrictOnDelete();
            $table->string('name', 150);
            $table->string('slug', 170)->unique();
            $table->string('make', 80);
            $table->string('model', 80);
            $table->unsignedSmallInteger('year')->nullable();
            $table->unsignedTinyInteger('seats');
            $table->string('transmission', 30);
            $table->string('fuel_type', 30);
            $table->string('color', 60);
            $table->text('description')->nullable();
            $table->decimal('daily_rate', 12, 2);
            $table->string('status', 30)->default('draft')->index();
            $table->boolean('is_featured')->default(false)->index();
            $table->timestamp('archived_at')->nullable();
            $table->timestamps();

            $table->index(['status', 'is_featured']);
            $table->index(['category_id', 'status']);
        });

        Schema::create('car_images', function (Blueprint $table) {
            $table->id();
            $table->foreignId('car_id')->constrained('cars')->cascadeOnDelete();
            $table->string('path', 255);
            $table->string('thumbnail_path', 255)->nullable();
            $table->string('alt_text', 200);
            $table->unsignedInteger('sort_order')->default(0);
            $table->boolean('is_primary')->default(false);
            $table->timestamps();

            $table->index(['car_id', 'sort_order']);
        });

        Schema::create('car_occasion', function (Blueprint $table) {
            $table->foreignId('car_id')->constrained('cars')->cascadeOnDelete();
            $table->foreignId('occasion_id')->constrained('occasions')->restrictOnDelete();
            $table->unique(['car_id', 'occasion_id']);
        });

        Schema::create('amenity_car', function (Blueprint $table) {
            $table->foreignId('amenity_id')->constrained('amenities')->cascadeOnDelete();
            $table->foreignId('car_id')->constrained('cars')->cascadeOnDelete();
            $table->unique(['amenity_id', 'car_id']);
        });

        Schema::create('car_rates', function (Blueprint $table) {
            $table->id();
            $table->foreignId('car_id')->constrained('cars')->cascadeOnDelete();
            $table->foreignId('occasion_id')->nullable()->constrained('occasions')->restrictOnDelete();
            $table->decimal('daily_rate', 12, 2);
            $table->timestamps();

            $table->unique(['car_id', 'occasion_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('car_rates');
        Schema::dropIfExists('amenity_car');
        Schema::dropIfExists('car_occasion');
        Schema::dropIfExists('car_images');
        Schema::dropIfExists('cars');
    }
};
