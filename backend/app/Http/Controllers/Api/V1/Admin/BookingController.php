<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\AdminBookingIndexRequest;
use App\Http\Requests\Admin\AdminBookingShowRequest;
use App\Http\Requests\Admin\BookingCancelRequest;
use App\Http\Requests\Admin\BookingCompleteRequest;
use App\Http\Requests\Admin\BookingConfirmRequest;
use App\Http\Requests\Admin\BookingDocumentShowRequest;
use App\Http\Requests\Admin\BookingRejectRequest;
use App\Http\Resources\AdminBookingResource;
use App\Models\Booking;
use App\Services\BookingService;
use App\Services\DocumentStorageService;
use App\Support\ApiResponse;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Symfony\Component\HttpFoundation\StreamedResponse;

class BookingController extends Controller
{
    public function __construct(
        private readonly BookingService $bookings,
        private readonly DocumentStorageService $documents,
    ) {}

    public function index(AdminBookingIndexRequest $request): JsonResponse
    {
        $filters = $request->validated();

        $query = Booking::query()
            ->with(['car:id,name,slug,make,model,driver_required,driver_id', 'car.driver:id,name,phone', 'occasion:id,name,slug']);

        if (! empty($filters['status'])) {
            $query->where('status', $filters['status']);
        }

        if (! empty($filters['car_id'])) {
            $query->where('car_id', (int) $filters['car_id']);
        }

        if (! empty($filters['from'])) {
            $query->where('end_date', '>=', $filters['from']);
        }

        if (! empty($filters['to'])) {
            $query->where('start_date', '<=', $filters['to']);
        }

        if (! empty($filters['q'])) {
            $term = $filters['q'];
            $query->where(function (Builder $sub) use ($term): void {
                $sub->where('reference', 'like', "%{$term}%")
                    ->orWhere('customer_name', 'like', "%{$term}%")
                    ->orWhere('email', 'like', "%{$term}%")
                    ->orWhere('phone', 'like', "%{$term}%");
            });
        }

        $bookings = $query->orderByDesc('id')->paginate((int) ($filters['per_page'] ?? 15));

        return ApiResponse::success(AdminBookingResource::collection($bookings), 'Bookings retrieved.');
    }

    public function show(AdminBookingShowRequest $request, Booking $booking): JsonResponse
    {
        $booking->load(['car.driver', 'occasion', 'histories.changedBy']);

        return ApiResponse::success(new AdminBookingResource($booking), 'Booking details retrieved.');
    }

    public function confirm(BookingConfirmRequest $request, Booking $booking): JsonResponse
    {
        $updated = $this->bookings->confirm($booking, $request->user(), $request->validated('reason'));

        return ApiResponse::success(new AdminBookingResource($updated), 'Booking confirmed successfully.');
    }

    public function reject(BookingRejectRequest $request, Booking $booking): JsonResponse
    {
        $updated = $this->bookings->reject($booking, $request->user(), $request->validated('reason'));

        return ApiResponse::success(new AdminBookingResource($updated), 'Booking rejected.');
    }

    public function cancel(BookingCancelRequest $request, Booking $booking): JsonResponse
    {
        $updated = $this->bookings->cancel($booking, $request->user(), $request->validated('reason'));

        return ApiResponse::success(new AdminBookingResource($updated), 'Booking cancelled.');
    }

    public function complete(BookingCompleteRequest $request, Booking $booking): JsonResponse
    {
        $updated = $this->bookings->complete($booking, $request->user(), $request->validated('reason'));

        return ApiResponse::success(new AdminBookingResource($updated), 'Booking marked completed.');
    }

    public function document(BookingDocumentShowRequest $request, Booking $booking, string $type): StreamedResponse
    {
        return match ($type) {
            'aadhaar' => $this->documents->streamDocument($booking->aadhaar_document_path, "{$booking->reference}-aadhaar"),
            'driving_license' => $this->documents->streamDocument($booking->driving_license_document_path, "{$booking->reference}-driving-license"),
            default => abort(404, 'Unknown document type.'),
        };
    }
}
