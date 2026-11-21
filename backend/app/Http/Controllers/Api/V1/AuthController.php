<?php

namespace App\Http\Controllers\Api\V1;

use App\Domain\Identity\Actions\RegisterUserAction;
use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Requests\Auth\RegisterRequest;
use App\Http\Requests\Auth\ResetPasswordRequest;
use App\Http\Requests\Auth\SendResetLinkRequest;
use App\Models\User;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Illuminate\Validation\ValidationException;
use Laravel\Sanctum\PersonalAccessToken;

class AuthController extends Controller
{
    public function register(RegisterRequest $request, RegisterUserAction $action): JsonResponse
    {
        $user = $action->execute(
            $request->validated('name'),
            $request->validated('email'),
            $request->validated('password'),
            $request->validated('referral_code'),
        );

        $user->sendEmailVerificationNotification();

        return response()->json([
            'data' => ['user' => ['id' => $user->id, 'name' => $user->name, 'email' => $user->email]],
            'message' => 'Registrasi berhasil. Silakan verifikasi email Anda.',
        ], 201);
    }

    public function resendVerification(): JsonResponse
    {
        $user = request()->user();

        if ($user->hasVerifiedEmail()) {
            return response()->json(['message' => 'Email sudah terverifikasi.']);
        }

        $user->sendEmailVerificationNotification();

        return response()->json(['message' => 'Email verifikasi dikirim ulang.']);
    }

    public function login(LoginRequest $request): JsonResponse
    {
        // AD-7: SPA cookie session. Auth::attempt authenticates the web guard
        // and the stateful API pipeline resolves Sanctum from the session.
        if (! Auth::attempt(
            ['email' => $request->validated('email'), 'password' => $request->validated('password')],
            $request->boolean('remember'),
        )) {
            throw ValidationException::withMessages(['email' => 'Email atau password salah.']);
        }

        // SPA mode runs the session pipeline; token-based clients don't.
        if ($request->hasSession()) {
            $request->session()->regenerate(); // session fixation protection
        }

        $user = $request->user();

        return response()->json([
            'data' => ['user' => ['id' => $user->id, 'name' => $user->name, 'email' => $user->email]],
            'message' => 'Login berhasil.',
        ]);
    }

    public function logout(): JsonResponse
    {
        $token = request()->user()->currentAccessToken();
        if ($token instanceof PersonalAccessToken) {
            $token->delete();
        }

        // C1/Security #7: terminate the SPA cookie session too, not only PATs.
        if (request()->hasSession()) {
            Auth::guard('web')->logout();
            request()->session()->invalidate();
            request()->session()->regenerateToken();
        }

        return response()->json(['message' => 'Logout berhasil.']);
    }

    public function me(): JsonResponse
    {
        $user = request()->user()->load('memberships.role', 'memberships.organization:id,name,slug,organization_type');

        $organizations = $user->memberships
            ->where('status', 'active')
            ->map(fn ($m) => [
                'id' => $m->organization->id,
                'name' => $m->organization->name,
                'slug' => $m->organization->slug,
                'role' => $m->role->slug,
                'referral_code' => $m->organization->referral_code,
            ])->values();

        return response()->json([
            'data' => [
                'user' => ['id' => $user->id, 'name' => $user->name, 'email' => $user->email],
                'organizations' => $organizations,
            ],
        ]);
    }

    public function sendResetLink(SendResetLinkRequest $request): JsonResponse
    {
        Password::sendResetLink($request->validated());

        return response()->json(['message' => 'Jika email terdaftar, tautan reset telah dikirim.']);
    }

    public function resetPassword(ResetPasswordRequest $request): JsonResponse
    {
        $status = Password::reset(
            $request->only('email', 'password', 'password_confirmation', 'token'),
            function (User $user, string $password) {
                $user->forceFill(['password' => Hash::make($password)])->save();
                event(new PasswordReset($user));
            },
        );

        if ($status !== Password::PASSWORD_RESET) {
            throw ValidationException::withMessages(['token' => __($status)]);
        }

        return response()->json(['message' => 'Password berhasil direset.']);
    }
}
