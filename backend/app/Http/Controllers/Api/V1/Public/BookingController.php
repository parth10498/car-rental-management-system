<?php

namespace App\Http\Controllers\Api\V1\Public;

use App\Http\Controllers\Controller;
use App\Http\Requests\Public\BookingStoreRequest;
use App\Http\Resources\PublicBookingResource;
use App\Services\BookingService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;

class BookingController extends Controller
{
    public function __construct(private readonly BookingService $bookings) {}

    public function store(BookingStoreRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $result = $this->bookings->submitGuestBooking($validated, $validated['idempotency_key'], [
            'aadhaar_document' => $request->file('aadhaar_document'),
            'driving_license_document' => $request->file('driving_license_document'),
        ]);

        $status = $result['replayed'] ? 200 : 201;
        $message = $result['replayed']
            ? 'Booking request already received; returning original reference.'
            : 'Booking request received; confirmation is pending.';

        return ApiResponse::success(new PublicBookingResource($result['booking']), $message, $status);
    }
}
