<?php

namespace App\Http\Controllers\Api\V1\Public;

use App\Http\Controllers\Controller;
use App\Http\Requests\Public\SiteSettingsRequest;
use App\Http\Requests\Public\TaxonomyPublicIndexRequest;
use App\Http\Resources\CategoryResource;
use App\Http\Resources\CouponResource;
use App\Http\Resources\OccasionResource;
use App\Http\Resources\TimeSlotResource;
use App\Models\Category;
use App\Models\Coupon;
use App\Models\Occasion;
use App\Models\TimeSlot;
use App\Services\SettingsService;
use App\Support\ApiResponse;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;

class TaxonomyController extends Controller
{
    public function __construct(private readonly SettingsService $settings) {}

    public function categories(TaxonomyPublicIndexRequest $request): JsonResponse
    {
        $categories = Category::query()
            ->active()
            ->whereHas('cars', fn ($q) => $q->published())
            ->withCount(['cars' => fn ($q) => $q->published()])
            ->orderBy('name')
            ->get();

        return ApiResponse::success(CategoryResource::collection($categories)->resolve(), 'Categories retrieved.');
    }

    public function occasions(TaxonomyPublicIndexRequest $request): JsonResponse
    {
        $occasions = Occasion::query()
            ->active()
            ->withCount(['cars' => fn ($q) => $q->published()])
            ->orderBy('name')
            ->get();

        return ApiResponse::success(OccasionResource::collection($occasions)->resolve(), 'Occasions retrieved.');
    }

    public function timeSlots(TaxonomyPublicIndexRequest $request): JsonResponse
    {
        $slots = TimeSlot::query()
            ->active()
            ->orderBy('sort_order')
            ->orderBy('hours')
            ->get();

        return ApiResponse::success(TimeSlotResource::collection($slots)->resolve(), 'Time slots retrieved.');
    }

    public function coupons(TaxonomyPublicIndexRequest $request): JsonResponse
    {
        $today = CarbonImmutable::now($this->settings->timezone())->toDateString();
        $coupons = Coupon::query()
            ->currentlyValid($today)
            ->orderByDesc('discount_value')
            ->get();

        return ApiResponse::success(CouponResource::collection($coupons)->resolve(), 'Active coupons retrieved.');
    }

    public function siteSettings(SiteSettingsRequest $request): JsonResponse
    {
        return ApiResponse::success($this->settings->publicSettings(), 'Site settings retrieved.');
    }
}
