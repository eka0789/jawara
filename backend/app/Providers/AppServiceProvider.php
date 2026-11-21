<?php

namespace App\Providers;

use App\Domain\Billing\Contracts\PaymentProvider;
use App\Domain\Billing\Providers\ManualPaymentProvider;
use App\Domain\Billing\Providers\XenditProvider;
use App\Domain\Shared\Contracts\SearchService;
use App\Domain\Shared\Search\DatabaseSearchService;
use App\Domain\Shared\Search\MeilisearchSearchService;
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
        // Tier 2: XenditProvider activates when PAYMENT_PROVIDER=xendit.
        $this->app->bind(PaymentProvider::class, function ($app) {
            return env('PAYMENT_PROVIDER', 'manual') === 'xendit'
                ? new XenditProvider
                : new ManualPaymentProvider;
        });

        // AD-10 (H7 audit fix): search behind interface — swap to Meilisearch
        // without touching controllers (Tier 4: driver-selectable).
        $this->app->bind(SearchService::class, function ($app) {
            return env('SEARCH_DRIVER', 'database') === 'meilisearch'
                ? new MeilisearchSearchService
                : new DatabaseSearchService;
        });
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

        // H7 (audit): public discovery routes are unauthenticated hot paths.
        RateLimiter::for('public', function (Request $request) {
            return Limit::perMinute(60)->by($request->ip());
        });

        // Inquiry POST is an unauthenticated write — stricter cap (NFR-9).
        RateLimiter::for('inquiry', function (Request $request) {
            return [
                Limit::perMinute(5)->by($request->ip()),
                Limit::perDay(50)->by($request->ip()),
            ];
        });
    }
}
