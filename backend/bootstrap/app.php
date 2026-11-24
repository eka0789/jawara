<?php

use App\Http\Middleware\EnsureOrganizationMember;
use App\Http\Middleware\EnsurePlatformRole;
use App\Http\Middleware\SecurityHeaders;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->alias([
            'org.member' => EnsureOrganizationMember::class,
            'platform.role' => EnsurePlatformRole::class,
        ]);

        // AD-7: SPA authentication — stateful requests from the frontend origin.
        $middleware->statefulApi();

        // Phase 11: security headers on every response.
        $middleware->append(SecurityHeaders::class);

        // Audit 2026-11-24: backend API-only TIDAK punya route bernama `login`.
        // Default Laravel memanggil route('login') untuk tamu pada route
        // ber-middleware `auth` → RouteNotFoundException (500). Tamu pada
        // /api/* kini dirender JSON 401 (lihat withExceptions di bawah); untuk
        // path non-API (mis. /broadcasting/auth) diarahkan ke root API.
        $middleware->redirectGuestsTo(fn (Request $request) => $request->is('api/*') ? null : '/');
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        // Audit 2026-11-24: /api/* HARUS selalu JSON. Tanpa header Accept,
        // AuthenticationException jatuh ke redirect/HTML (route `login` tidak
        // ada di app API-only) → 500 HTML, bukan 401 JSON. Ini menyembunyikan
        // status sesungguhnya dari klien non-browser (curl/mobile).
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson()
        );
    })->create();
