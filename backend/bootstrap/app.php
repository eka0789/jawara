<?php

use App\Http\Middleware\EnsureOrganizationMember;
use App\Http\Middleware\EnsurePlatformRole;
use App\Http\Middleware\SecurityHeaders;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;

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
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        //
    })->create();
