<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ReportExportRequest;
use App\Http\Requests\Admin\ReportIndexRequest;
use App\Services\ReportService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Response;

class ReportController extends Controller
{
    public function __construct(private readonly ReportService $reports) {}

    public function index(ReportIndexRequest $request): JsonResponse
    {
        $filters = $request->validated();
        $summary = $this->reports->reportSummary(
            $filters['from'] ?? null,
            $filters['to'] ?? null,
            isset($filters['car_id']) ? (int) $filters['car_id'] : null
        );

        return ApiResponse::success($summary, 'Report metrics retrieved.');
    }

    public function export(ReportExportRequest $request): Response
    {
        $csv = $this->reports->buildBookingsCsv($request->validated());
        $filename = 'bookings-export-'.now('Asia/Kolkata')->format('Ymd-His').'.csv';

        return response($csv, 200, [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => "attachment; filename=\"{$filename}\"",
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }
}
