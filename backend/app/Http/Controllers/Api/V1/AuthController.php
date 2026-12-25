<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Requests\Auth\LogoutRequest;
use App\Http\Requests\Auth\MeRequest;
use App\Http\Resources\UserResource;
use App\Services\AuditLogService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Auth;

class AuthController extends Controller
{
    public function __construct(private readonly AuditLogService $auditLog) {}

    public function login(LoginRequest $request): JsonResponse
    {
        $credentials = $request->only(['email', 'password']);
        $remember = $request->boolean('remember');

        if (! Auth::guard('web')->attempt($credentials, $remember)) {
            return ApiResponse::error('Invalid email or password.', 'INVALID_CREDENTIALS', 422, [
                'email' => ['The provided credentials are incorrect.'],
            ]);
        }

        $user = Auth::guard('web')->user();

        if (! $user || ! $user->hasAnyRole(['admin', 'staff'])) {
            Auth::guard('web')->logout();

            return ApiResponse::error('You are not authorized to access the admin portal.', 'FORBIDDEN', 403);
        }

        if ($request->hasSession()) {
            $request->session()->regenerate();
        }

        $this->auditLog->record($user->id, 'auth.login', 'user', $user->id, [
            'ip' => $request->ip(),
        ]);

        return ApiResponse::success(new UserResource($user), 'Signed in successfully.');
    }

    public function logout(LogoutRequest $request): JsonResponse
    {
        $user = $request->user();

        if ($user) {
            $this->auditLog->record($user->id, 'auth.logout', 'user', $user->id);
        }

        Auth::guard('web')->logout();

        if ($request->hasSession()) {
            $request->session()->invalidate();
            $request->session()->regenerateToken();
        }

        return ApiResponse::success(null, 'Signed out successfully.');
    }

    public function me(MeRequest $request): JsonResponse
    {
        $user = $request->user();

        if (! $user || ! $user->hasAnyRole(['admin', 'staff'])) {
            return ApiResponse::error('You are not authorized to access the admin portal.', 'FORBIDDEN', 403);
        }

        return ApiResponse::success(new UserResource($user), 'Authenticated user retrieved.');
    }
}
