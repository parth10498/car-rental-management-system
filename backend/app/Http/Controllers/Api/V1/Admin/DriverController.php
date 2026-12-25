<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Exceptions\DomainConflictException;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\DriverDeleteRequest;
use App\Http\Requests\Admin\DriverDocumentShowRequest;
use App\Http\Requests\Admin\DriverIndexRequest;
use App\Http\Requests\Admin\DriverStoreRequest;
use App\Http\Requests\Admin\DriverUpdateRequest;
use App\Http\Resources\DriverResource;
use App\Models\Driver;
use App\Services\AuditLogService;
use App\Services\DocumentStorageService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Symfony\Component\HttpFoundation\StreamedResponse;

class DriverController extends Controller
{
    public function __construct(
        private readonly AuditLogService $auditLog,
        private readonly DocumentStorageService $documents,
    ) {}

    public function index(DriverIndexRequest $request): JsonResponse
    {
        $drivers = Driver::query()
            ->withCount('cars')
            ->when($request->boolean('active_only'), fn ($q) => $q->active())
            ->orderByDesc('is_active')
            ->orderBy('name')
            ->get();

        return ApiResponse::success(DriverResource::collection($drivers)->resolve(), 'Drivers retrieved.');
    }

    public function store(DriverStoreRequest $request): JsonResponse
    {
        $data = $request->validated();
        unset($data['license_document'], $data['aadhaar_document']);

        if ($request->hasFile('license_document')) {
            $data['license_document_path'] = $this->documents->storePrivateDocument(
                $request->file('license_document'),
                'documents/drivers/licenses',
                'license_document'
            );
        }

        if ($request->hasFile('aadhaar_document')) {
            $data['aadhaar_document_path'] = $this->documents->storePrivateDocument(
                $request->file('aadhaar_document'),
                'documents/drivers/aadhaar',
                'aadhaar_document'
            );
        }

        $driver = Driver::query()->create($data);
        $this->auditLog->record($request->user()->id, 'driver.created', 'driver', $driver->id);

        return ApiResponse::success(new DriverResource($driver), 'Driver added successfully.', 201);
    }

    public function update(DriverUpdateRequest $request, Driver $driver): JsonResponse
    {
        $data = $request->validated();
        unset($data['license_document'], $data['aadhaar_document']);

        if ($request->hasFile('license_document')) {
            $data['license_document_path'] = $this->documents->storePrivateDocument(
                $request->file('license_document'),
                'documents/drivers/licenses',
                'license_document',
                $driver->license_document_path
            );
        }

        if ($request->hasFile('aadhaar_document')) {
            $data['aadhaar_document_path'] = $this->documents->storePrivateDocument(
                $request->file('aadhaar_document'),
                'documents/drivers/aadhaar',
                'aadhaar_document',
                $driver->aadhaar_document_path
            );
        }

        $driver->update($data);
        $this->auditLog->record($request->user()->id, 'driver.updated', 'driver', $driver->id);

        return ApiResponse::success(new DriverResource($driver->fresh()->loadCount('cars')), 'Driver updated successfully.');
    }

    public function destroy(DriverDeleteRequest $request, Driver $driver): JsonResponse
    {
        if ($driver->cars()->exists()) {
            throw new DomainConflictException(
                'Cannot delete a driver assigned to existing vehicles. Deactivate or reassign those vehicles first.',
                'DRIVER_IN_USE',
                [],
                null,
                409
            );
        }

        $driverId = $driver->id;
        $this->documents->deleteIfExists($driver->license_document_path);
        $this->documents->deleteIfExists($driver->aadhaar_document_path);
        $driver->delete();
        $this->auditLog->record($request->user()->id, 'driver.deleted', 'driver', $driverId);

        return ApiResponse::success(null, 'Driver deleted successfully.');
    }

    public function document(DriverDocumentShowRequest $request, Driver $driver, string $type): StreamedResponse
    {
        return match ($type) {
            'license' => $this->documents->streamDocument($driver->license_document_path, "driver-{$driver->id}-license"),
            'aadhaar' => $this->documents->streamDocument($driver->aadhaar_document_path, "driver-{$driver->id}-aadhaar"),
            default => abort(404, 'Unknown document type.'),
        };
    }
}
