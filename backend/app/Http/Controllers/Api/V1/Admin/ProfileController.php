<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\PasswordUpdateRequest;
use App\Http\Requests\Admin\ProfileUpdateRequest;
use App\Http\Resources\UserResource;
use App\Services\AuditLogService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Hash;

class ProfileController extends Controller
{
    public function __construct(private readonly AuditLogService $auditLog) {}

    public function update(ProfileUpdateRequest $request): JsonResponse
    {
        $user = $request->user();
        $user->update($request->validated());

        $this->auditLog->record($user->id, 'profile.updated', 'user', $user->id);

        return ApiResponse::success(new UserResource($user->fresh()), 'Profile updated successfully.');
    }

    public function updatePassword(PasswordUpdateRequest $request): JsonResponse
    {
        $user = $request->user();
        $user->update([
            'password' => Hash::make($request->validated('password')),
        ]);

        if ($request->hasSession()) {
            $request->session()->regenerate();
        }

        $this->auditLog->record($user->id, 'profile.password_changed', 'user', $user->id);

        return ApiResponse::success(null, 'Password updated successfully.');
    }
}
