<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\DashboardRequest;
use App\Http\Resources\AdminBookingResource;
use App\Services\ReportService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;

class DashboardController extends Controller
{
    public function __construct(private readonly ReportService $reports) {}

    public function index(DashboardRequest $request): JsonResponse
    {
        $metrics = $this->reports->dashboardMetrics();
        $metrics['upcoming_pickups'] = AdminBookingResource::collection($metrics['upcoming_pickups'])->resolve();
        $metrics['recent_pending'] = AdminBookingResource::collection($metrics['recent_pending'])->resolve();

        return ApiResponse::success($metrics, 'Dashboard metrics retrieved.');
    }
}
