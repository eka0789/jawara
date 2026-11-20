<?php

namespace App\Http\Controllers\Api\V1;

use App\Domain\Identity\Actions\RegisterUserAction;
use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Requests\Auth\RegisterRequest;
use App\Http\Requests\Auth\ResetPasswordRequest;
use App\Http\Requests\Auth\SendResetLinkRequest;
use App\Http\Requests\Auth\VerifyEmailRequest;
use App\Models\User;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function register(RegisterRequest $request, RegisterUserAction $action): JsonResponse
    {
        $user = $action->execute(
            $request->validated('name'),
            $request->validated('email'),
            $request->validated('password'),
        );

        $user->sendEmailVerificationNotification();

        return response()->json([
            'data' => ['user' => ['id' => $user->id, 'name' => $user->name, 'email' => $user->email]],
            'message' => 'Registrasi berhasil. Silakan verifikasi email Anda.',
        ], 201);
    }

    public function verifyEmail(VerifyEmailRequest $request): JsonResponse
    {
        $user = User::findOrFail($request->validated('id'));

        if ($user->hasVerifiedEmail()) {
            return response()->json(['message' => 'Email sudah terverifikasi.']);
        }

        if (! hash_equals((string) $request->validated('hash'), sha1($user->getEmailForVerification()))) {
            throw ValidationException::withMessages(['hash' => 'Token verifikasi tidak valid.']);
        }

        $user->markEmailAsVerified();

        return response()->json(['message' => 'Email berhasil diverifikasi.']);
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
        $user = User::where('email', $request->validated('email'))->first();

        if (! $user || ! Hash::check($request->validated('password'), $user->password)) {
            throw ValidationException::withMessages(['email' => 'Email atau password salah.']);
        }

        $user->load('memberships.role');

        return response()->json([
            'data' => ['user' => ['id' => $user->id, 'name' => $user->name, 'email' => $user->email]],
            'message' => 'Login berhasil.',
        ]);
    }

    public function logout(): JsonResponse
    {
        if ($token = request()->user()->currentAccessToken()) {
            $token->delete();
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
