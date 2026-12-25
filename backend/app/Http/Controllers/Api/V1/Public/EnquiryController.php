<?php

namespace App\Http\Controllers\Api\V1\Public;

use App\Enums\EnquiryStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Public\EnquiryStoreRequest;
use App\Http\Resources\EnquiryResource;
use App\Models\Enquiry;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;

class EnquiryController extends Controller
{
    public function store(EnquiryStoreRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $enquiry = Enquiry::query()->create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'phone' => $validated['phone'] ?? null,
            'message' => $validated['message'],
            'status' => EnquiryStatus::New,
        ]);

        return ApiResponse::success(
            new EnquiryResource($enquiry),
            'Thank you for reaching out. Our concierge team will respond shortly.',
            201
        );
    }
}
