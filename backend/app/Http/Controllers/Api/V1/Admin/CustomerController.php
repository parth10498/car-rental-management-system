<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\CustomerIndexRequest;
use App\Models\Booking;
use App\Support\ApiResponse;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class CustomerController extends Controller
{
    public function index(CustomerIndexRequest $request): JsonResponse
    {
        $filters = $request->validated();
        $perPage = (int) ($filters['per_page'] ?? 15);

        $query = Booking::query()
            ->select([
                'email',
                DB::raw('MAX(customer_name) as customer_name'),
                DB::raw('MAX(phone) as phone'),
                DB::raw('COUNT(*) as bookings_count'),
                DB::raw("SUM(CASE WHEN status IN ('confirmed', 'completed') THEN 1 ELSE 0 END) as confirmed_count"),
                DB::raw("COALESCE(SUM(CASE WHEN status IN ('confirmed', 'completed') THEN total ELSE 0 END), 0) as confirmed_total"),
                DB::raw('MAX(start_date) as latest_rental_date'),
                DB::raw('MAX(created_at) as last_booking_at'),
            ])
            ->when(! empty($filters['q']), function (Builder $q) use ($filters): void {
                $term = $filters['q'];
                $q->where(function (Builder $sub) use ($term): void {
                    $sub->where('customer_name', 'like', "%{$term}%")
                        ->orWhere('email', 'like', "%{$term}%")
                        ->orWhere('phone', 'like', "%{$term}%");
                });
            })
            ->groupBy('email')
            ->orderByDesc('last_booking_at');

        $paginator = $query->paginate($perPage);

        $items = collect($paginator->items())->map(fn ($row) => [
            'customer_name' => $row->customer_name,
            'email' => $row->email,
            'phone' => $row->phone,
            'bookings_count' => (int) $row->bookings_count,
            'confirmed_count' => (int) $row->confirmed_count,
            'confirmed_total' => number_format((float) $row->confirmed_total, 2, '.', ''),
            'latest_rental_date' => $row->latest_rental_date,
            'last_booking_at' => $row->last_booking_at,
        ])->values()->all();

        return ApiResponse::success($items, 'Customers retrieved.', 200, [
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'from' => $paginator->firstItem(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'to' => $paginator->lastItem(),
                'total' => $paginator->total(),
            ],
            'links' => [
                'first' => $paginator->url(1),
                'last' => $paginator->url($paginator->lastPage()),
                'prev' => $paginator->previousPageUrl(),
                'next' => $paginator->nextPageUrl(),
            ],
        ]);
    }
}
