<?php

use App\Models\ConversationParticipant;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Broadcast;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return response()->json(['name' => 'JAWARA API', 'status' => 'ok']);
});

// Tier 4 realtime: private channel auth untuk Echo/Reverb (frontend SPA).
// Sanctum cookie session — hanya peserta channel yang terotorisasi (AD-7).
Broadcast::routes();

// Otorisasi channel privat percakapan: hanya peserta percakapan.
Broadcast::channel('conversation.{conversationId}', function (User $user, string $conversationId) {
    return ConversationParticipant::query()
        ->where('conversation_id', $conversationId)
        ->where('user_id', $user->id)
        ->exists();
});

// M11: signed email verification (Laravel standard). The MustVerifyEmail
// notification builds this URL with expiry + signature; forged links fail.
Route::get('/email/verify/{id}/{hash}', function (Request $request, string $id, string $hash) {
    $user = User::findOrFail($id);

    if (! hash_equals((string) $hash, sha1($user->getEmailForVerification()))) {
        return redirect()->away(config('jawara.frontend_url', 'http://localhost:3000').'/login?verify=invalid');
    }

    if (! $user->hasVerifiedEmail()) {
        $user->markEmailAsVerified();
    }

    return redirect()->away(config('jawara.frontend_url', 'http://localhost:3000').'/login?verify=ok');
})->middleware(['signed'])->name('verification.verify');

// The password reset email builds this named route (SPA flow): the email link
// lands on the Next.js frontend which calls the API reset endpoint.
Route::get('/password-reset/{token}', function (Request $request, string $token) {
    $frontend = rtrim(config('jawara.frontend_url', 'http://localhost:3000'), '/');

    return redirect()->away($frontend.'/reset-password?token='.$token.'&email='.urlencode($request->query('email', '')));
})->name('password.reset');
