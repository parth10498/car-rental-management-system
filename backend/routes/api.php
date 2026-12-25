<?php

use App\Http\Controllers\Api\V1\Admin\AmenityController as AdminAmenityController;
use App\Http\Controllers\Api\V1\Admin\BlockController as AdminBlockController;
use App\Http\Controllers\Api\V1\Admin\BookingController as AdminBookingController;
use App\Http\Controllers\Api\V1\Admin\CalendarController as AdminCalendarController;
use App\Http\Controllers\Api\V1\Admin\CarController as AdminCarController;
use App\Http\Controllers\Api\V1\Admin\CarImageController as AdminCarImageController;
use App\Http\Controllers\Api\V1\Admin\CategoryController as AdminCategoryController;
use App\Http\Controllers\Api\V1\Admin\CouponController as AdminCouponController;
use App\Http\Controllers\Api\V1\Admin\CustomerController as AdminCustomerController;
use App\Http\Controllers\Api\V1\Admin\DashboardController as AdminDashboardController;
use App\Http\Controllers\Api\V1\Admin\DriverController as AdminDriverController;
use App\Http\Controllers\Api\V1\Admin\EnquiryController as AdminEnquiryController;
use App\Http\Controllers\Api\V1\Admin\OccasionController as AdminOccasionController;
use App\Http\Controllers\Api\V1\Admin\ProfileController as AdminProfileController;
use App\Http\Controllers\Api\V1\Admin\ReportController as AdminReportController;
use App\Http\Controllers\Api\V1\Admin\SettingsController as AdminSettingsController;
use App\Http\Controllers\Api\V1\Admin\TimeSlotController as AdminTimeSlotController;
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\Public\BookingController as PublicBookingController;
use App\Http\Controllers\Api\V1\Public\CarController as PublicCarController;
use App\Http\Controllers\Api\V1\Public\EnquiryController as PublicEnquiryController;
use App\Http\Controllers\Api\V1\Public\TaxonomyController as PublicTaxonomyController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function (): void {
    // Public catalog & discovery
    Route::get('/cars', [PublicCarController::class, 'index']);
    Route::get('/cars/{slug}', [PublicCarController::class, 'show']);
    Route::get('/cars/{slug}/availability', [PublicCarController::class, 'availability'])
        ->middleware('throttle:availability');
    Route::post('/cars/{slug}/quote', [PublicCarController::class, 'quote'])
        ->middleware('throttle:availability');

    Route::get('/categories', [PublicTaxonomyController::class, 'categories']);
    Route::get('/occasions', [PublicTaxonomyController::class, 'occasions']);
    Route::get('/time-slots', [PublicTaxonomyController::class, 'timeSlots']);
    Route::get('/coupons', [PublicTaxonomyController::class, 'coupons']);
    Route::get('/site-settings', [PublicTaxonomyController::class, 'siteSettings']);

    Route::post('/bookings', [PublicBookingController::class, 'store'])
        ->middleware('throttle:booking');
    Route::post('/enquiries', [PublicEnquiryController::class, 'store'])
        ->middleware('throttle:enquiry');

    // Authentication (cookie/session-based Sanctum SPA auth; no public registration)
    Route::post('/auth/login', [AuthController::class, 'login'])
        ->middleware('throttle:login');

    Route::middleware('auth:sanctum')->group(function (): void {
        Route::post('/auth/logout', [AuthController::class, 'logout']);
        Route::get('/auth/me', [AuthController::class, 'me']);

        Route::prefix('admin')->group(function (): void {
            Route::put('/profile', [AdminProfileController::class, 'update']);
            Route::put('/profile/password', [AdminProfileController::class, 'updatePassword']);

            Route::get('/dashboard', [AdminDashboardController::class, 'index']);

            // Fleet management
            Route::get('/cars', [AdminCarController::class, 'index']);
            Route::post('/cars', [AdminCarController::class, 'store']);
            Route::get('/cars/{car}', [AdminCarController::class, 'show']);
            Route::patch('/cars/{car}', [AdminCarController::class, 'update']);
            Route::delete('/cars/{car}', [AdminCarController::class, 'destroy']);

            Route::post('/cars/{car}/images', [AdminCarImageController::class, 'store']);
            Route::patch('/cars/{car}/images/{image}', [AdminCarImageController::class, 'update']);
            Route::delete('/cars/{car}/images/{image}', [AdminCarImageController::class, 'destroy']);

            // Taxonomies (allowlisted resources)
            Route::get('/categories', [AdminCategoryController::class, 'index']);
            Route::post('/categories', [AdminCategoryController::class, 'store']);
            Route::patch('/categories/{id}', [AdminCategoryController::class, 'update']);
            Route::delete('/categories/{id}', [AdminCategoryController::class, 'destroy']);

            Route::get('/occasions', [AdminOccasionController::class, 'index']);
            Route::post('/occasions', [AdminOccasionController::class, 'store']);
            Route::patch('/occasions/{id}', [AdminOccasionController::class, 'update']);
            Route::delete('/occasions/{id}', [AdminOccasionController::class, 'destroy']);

            Route::get('/amenities', [AdminAmenityController::class, 'index']);
            Route::post('/amenities', [AdminAmenityController::class, 'store']);
            Route::patch('/amenities/{id}', [AdminAmenityController::class, 'update']);
            Route::delete('/amenities/{id}', [AdminAmenityController::class, 'destroy']);

            Route::get('/drivers', [AdminDriverController::class, 'index']);
            Route::post('/drivers', [AdminDriverController::class, 'store']);
            Route::patch('/drivers/{driver}', [AdminDriverController::class, 'update']);
            Route::delete('/drivers/{driver}', [AdminDriverController::class, 'destroy']);
            Route::get('/drivers/{driver}/documents/{type}', [AdminDriverController::class, 'document']);

            Route::get('/time-slots', [AdminTimeSlotController::class, 'index']);
            Route::post('/time-slots', [AdminTimeSlotController::class, 'store']);
            Route::patch('/time-slots/{id}', [AdminTimeSlotController::class, 'update']);
            Route::delete('/time-slots/{id}', [AdminTimeSlotController::class, 'destroy']);

            Route::get('/coupons', [AdminCouponController::class, 'index']);
            Route::post('/coupons', [AdminCouponController::class, 'store']);
            Route::patch('/coupons/{coupon}', [AdminCouponController::class, 'update']);
            Route::delete('/coupons/{coupon}', [AdminCouponController::class, 'destroy']);

            // Bookings & state transitions
            Route::get('/bookings', [AdminBookingController::class, 'index']);
            Route::get('/bookings/{booking}', [AdminBookingController::class, 'show']);
            Route::get('/bookings/{booking}/documents/{type}', [AdminBookingController::class, 'document']);
            Route::post('/bookings/{booking}/confirm', [AdminBookingController::class, 'confirm']);
            Route::post('/bookings/{booking}/reject', [AdminBookingController::class, 'reject']);
            Route::post('/bookings/{booking}/cancel', [AdminBookingController::class, 'cancel']);
            Route::post('/bookings/{booking}/complete', [AdminBookingController::class, 'complete']);

            // Calendar & availability blocks
            Route::get('/calendar', [AdminCalendarController::class, 'index']);
            Route::get('/blocks', [AdminBlockController::class, 'index']);
            Route::post('/blocks', [AdminBlockController::class, 'store']);
            Route::delete('/blocks/{block}', [AdminBlockController::class, 'destroy']);

            // Customers, reports, settings & enquiries
            Route::get('/customers', [AdminCustomerController::class, 'index']);
            Route::get('/reports', [AdminReportController::class, 'index']);
            Route::get('/reports/export', [AdminReportController::class, 'export']);
            Route::get('/settings', [AdminSettingsController::class, 'index']);
            Route::patch('/settings', [AdminSettingsController::class, 'update']);
            Route::post('/settings/test-webhook', [AdminSettingsController::class, 'testWebhook']);
            Route::get('/enquiries', [AdminEnquiryController::class, 'index']);
            Route::patch('/enquiries/{enquiry}', [AdminEnquiryController::class, 'update']);
        });
    });
});
