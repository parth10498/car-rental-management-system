<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\EnquiryIndexRequest;
use App\Http\Requests\Admin\EnquiryUpdateRequest;
use App\Http\Resources\EnquiryResource;
use App\Models\Enquiry;
use App\Services\AuditLogService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;

class EnquiryController extends Controller
{
    public function __construct(private readonly AuditLogService $auditLog) {}

    public function index(EnquiryIndexRequest $request): JsonResponse
    {
        $filters = $request->validated();

        $enquiries = Enquiry::query()
            ->when(! empty($filters['status']), fn ($q) => $q->where('status', $filters['status']))
            ->orderByDesc('id')
            ->paginate((int) ($filters['per_page'] ?? 15));

        return ApiResponse::success(EnquiryResource::collection($enquiries), 'Enquiries retrieved.');
    }

    public function update(EnquiryUpdateRequest $request, Enquiry $enquiry): JsonResponse
    {
        $enquiry->update(['status' => $request->validated('status')]);
        $this->auditLog->record($request->user()->id, 'enquiry.updated', 'enquiry', $enquiry->id, [
            'status' => $enquiry->status->value,
        ]);

        return ApiResponse::success(new EnquiryResource($enquiry->fresh()), 'Enquiry updated.');
    }
}
