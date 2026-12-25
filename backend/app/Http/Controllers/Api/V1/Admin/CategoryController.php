<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Exceptions\DomainConflictException;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\CategoryDeleteRequest;
use App\Http\Requests\Admin\CategoryIndexRequest;
use App\Http\Requests\Admin\CategoryStoreRequest;
use App\Http\Requests\Admin\CategoryUpdateRequest;
use App\Http\Resources\CategoryResource;
use App\Models\Category;
use App\Services\AuditLogService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;

class CategoryController extends Controller
{
    public function __construct(private readonly AuditLogService $auditLog) {}

    public function index(CategoryIndexRequest $request): JsonResponse
    {
        $categories = Category::query()->withCount('cars')->orderBy('name')->get();

        return ApiResponse::success(CategoryResource::collection($categories)->resolve(), 'Categories retrieved.');
    }

    public function store(CategoryStoreRequest $request): JsonResponse
    {
        $category = Category::query()->create($request->validated());
        $this->auditLog->record($request->user()->id, 'category.created', 'category', $category->id);

        return ApiResponse::success(new CategoryResource($category), 'Category created successfully.', 201);
    }

    public function update(CategoryUpdateRequest $request, int $id): JsonResponse
    {
        $category = Category::query()->findOrFail($id);
        $category->update($request->validated());
        $this->auditLog->record($request->user()->id, 'category.updated', 'category', $category->id);

        return ApiResponse::success(new CategoryResource($category->fresh()), 'Category updated successfully.');
    }

    public function destroy(CategoryDeleteRequest $request, int $id): JsonResponse
    {
        $category = Category::query()->findOrFail($id);
        if ($category->cars()->exists()) {
            throw new DomainConflictException(
                'Cannot delete a category assigned to existing cars. Deactivate it instead.',
                'CATEGORY_IN_USE',
                [],
                null,
                409
            );
        }

        $category->delete();
        $this->auditLog->record($request->user()->id, 'category.deleted', 'category', $id);

        return ApiResponse::success(null, 'Category deleted successfully.');
    }
}
