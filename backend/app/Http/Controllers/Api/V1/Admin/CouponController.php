<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\CouponDeleteRequest;
use App\Http\Requests\Admin\CouponIndexRequest;
use App\Http\Requests\Admin\CouponStoreRequest;
use App\Http\Requests\Admin\CouponUpdateRequest;
use App\Http\Resources\CouponResource;
use App\Models\Coupon;
use App\Services\AuditLogService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;

class CouponController extends Controller
{
    public function __construct(private readonly AuditLogService $auditLog) {}

    public function index(CouponIndexRequest $request): JsonResponse
    {
        $coupons = Coupon::query()->orderByDesc('is_active')->orderByDesc('created_at')->get();

        return ApiResponse::success(CouponResource::collection($coupons)->resolve(), 'Coupons retrieved.');
    }

    public function store(CouponStoreRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $coupon = Coupon::query()->create([
            'code' => strtoupper(trim($validated['code'])),
            'name' => trim($validated['name']),
            'description' => $validated['description'] ?? null,
            'discount_type' => $validated['discount_type'],
            'discount_value' => $validated['discount_value'],
            'min_subtotal' => $validated['min_subtotal'] ?? 0,
            'max_discount' => $validated['max_discount'] ?? null,
            'usage_limit' => $validated['usage_limit'] ?? null,
            'starts_at' => $validated['starts_at'] ?? null,
            'expires_at' => $validated['expires_at'] ?? null,
            'is_active' => $validated['is_active'] ?? true,
        ]);

        $this->auditLog->record($request->user()->id, 'coupon.created', 'coupon', $coupon->id, [
            'code' => $coupon->code,
            'discount_type' => $coupon->discount_type,
            'discount_value' => $coupon->discount_value,
        ]);

        return ApiResponse::success(new CouponResource($coupon), 'Coupon created successfully.', 201);
    }

    public function update(CouponUpdateRequest $request, Coupon $coupon): JsonResponse
    {
        $validated = $request->validated();
        if (array_key_exists('code', $validated)) {
            $validated['code'] = strtoupper(trim((string) $validated['code']));
        }
        if (array_key_exists('min_subtotal', $validated) && $validated['min_subtotal'] === null) {
            $validated['min_subtotal'] = 0;
        }

        $coupon->update($validated);

        $this->auditLog->record($request->user()->id, 'coupon.updated', 'coupon', $coupon->id, [
            'code' => $coupon->code,
            'fields' => array_keys($validated),
        ]);

        return ApiResponse::success(new CouponResource($coupon->fresh()), 'Coupon updated successfully.');
    }

    public function destroy(CouponDeleteRequest $request, Coupon $coupon): JsonResponse
    {
        $code = $coupon->code;
        $couponId = $coupon->id;
        $coupon->delete();

        $this->auditLog->record($request->user()->id, 'coupon.deleted', 'coupon', $couponId, [
            'code' => $code,
        ]);

        return ApiResponse::success(null, 'Coupon deleted successfully.');
    }
}
