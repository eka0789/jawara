<?php

use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\BusinessProfileController;
use App\Http\Controllers\Api\V1\DirectoryController;
use App\Http\Controllers\Api\V1\HealthController;
use App\Http\Controllers\Api\V1\OrganizationController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    Route::get('/health', HealthController::class)->name('health');

    // Public auth endpoints (FR-1). Rate limited per NFR-9.
    Route::middleware('throttle:auth')->group(function () {
        Route::post('/auth/register', [AuthController::class, 'register']);
        Route::post('/auth/login', [AuthController::class, 'login']);
        Route::post('/auth/email/verify', [AuthController::class, 'verifyEmail']);
        Route::post('/auth/password/forgot', [AuthController::class, 'sendResetLink']);
        Route::post('/auth/password/reset', [AuthController::class, 'resetPassword']);
    });

    Route::middleware('auth:sanctum')->group(function () {
        Route::post('/auth/logout', [AuthController::class, 'logout']);
        Route::get('/auth/me', [AuthController::class, 'me']);
        Route::post('/auth/email/resend', [AuthController::class, 'resendVerification']);

        Route::get('/organizations', [OrganizationController::class, 'index']);
        Route::post('/organizations', [OrganizationController::class, 'store']);
        Route::get('/organizations/{id}', [OrganizationController::class, 'show'])
            ->middleware('org.member');
        Route::patch('/organizations/{id}', [OrganizationController::class, 'update'])
            ->middleware('org.member');
        Route::get('/organizations/{id}/members', [OrganizationController::class, 'members'])
            ->middleware('org.member');
        Route::post('/organizations/{id}/members/invite', [OrganizationController::class, 'inviteMember'])
            ->middleware('org.member');
        Route::patch('/organizations/{id}/members/{memberId}/role', [OrganizationController::class, 'updateMemberRole'])
            ->middleware('org.member');
        Route::delete('/organizations/{id}/members/{memberId}', [OrganizationController::class, 'removeMember'])
            ->middleware('org.member');
        Route::post('/organizations/invitations/accept', [OrganizationController::class, 'acceptInvitation']);

        // Business profile management (org context required).
        Route::middleware('org.member')->group(function () {
            Route::get('/businesses/profile', [BusinessProfileController::class, 'show']);
            Route::put('/businesses/profile', [BusinessProfileController::class, 'update']);
            Route::post('/businesses/profile/logo', [BusinessProfileController::class, 'uploadLogo']);
            Route::post('/businesses/profile/verification', [BusinessProfileController::class, 'submitVerification']);
        });
    });

    // Public directory (FR-4) — no auth, published profiles only.
    Route::get('/directory', [DirectoryController::class, 'index']);
    Route::get('/directory/autocomplete', [DirectoryController::class, 'autocomplete']);
    Route::get('/directory/categories', [DirectoryController::class, 'categories']);
    Route::get('/directory/locations', [DirectoryController::class, 'locations']);
    Route::get('/directory/{slug}', [DirectoryController::class, 'show'])->where('slug', '.*');
});
