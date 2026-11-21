<?php

namespace App\Providers;

use App\Domain\Billing\Contracts\PaymentProvider;
use App\Domain\Billing\Providers\ManualPaymentProvider;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        // Payment provider abstraction (spec Phase 09). Swap to Midtrans/Xendit
        // implementation via config — no domain refactor (D-004).
        $this->app->bind(PaymentProvider::class, ManualPaymentProvider::class);
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // NFR-9: rate limiting for authentication and public submission endpoints.
        RateLimiter::for('auth', function (Request $request) {
            return Limit::perMinute(10)->by($request->ip());
        });

        RateLimiter::for('webhook', function (Request $request) {
            return Limit::perMinute(60)->by($request->ip());
        });
    }
}
