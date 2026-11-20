<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return response()->json(['name' => 'JAWARA API', 'status' => 'ok']);
});

// The password reset email builds this named route (SPA flow): the email link
// lands on the Next.js frontend which calls the API reset endpoint.
Route::get('/password-reset/{token}', function (Request $request, string $token) {
    $frontend = rtrim(env('FRONTEND_URL', 'http://localhost:3000'), '/');

    return redirect()->away($frontend.'/reset-password?token='.$token.'&email='.urlencode($request->query('email', '')));
})->name('password.reset');
