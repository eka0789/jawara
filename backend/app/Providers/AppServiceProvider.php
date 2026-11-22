<?php

namespace App\Providers;

use App\Domain\AI\Contracts\AiProvider;
use App\Domain\AI\Providers\GeminiProvider;
use App\Domain\AI\Providers\NullAiProvider;
use App\Domain\Billing\Contracts\PaymentProvider;
use App\Domain\Billing\Providers\ManualPaymentProvider;
use App\Domain\Billing\Providers\MidtransProvider;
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
        // Tier 2: XenditProvider activates when PAYMENT_PROVIDER=xendit;
        // ROADMAP: MidtransProvider (Snap) activates when PAYMENT_PROVIDER=midtrans.
        $this->app->bind(PaymentProvider::class, function ($app) {
            return match (env('PAYMENT_PROVIDER', 'manual')) {
                'xendit' => new XenditProvider,
                'midtrans' => new MidtransProvider,
                default => new ManualPaymentProvider,
            };
        });

        // AD-10 (H7 audit fix): search behind interface — swap to Meilisearch
        // without touching controllers (Tier 4: driver-selectable).
        $this->app->bind(SearchService::class, function ($app) {
            return env('SEARCH_DRIVER', 'database') === 'meilisearch'
                ? new MeilisearchSearchService
                : new DatabaseSearchService;
        });

        // Tier 5 (JAWARA Pintar): LLM features behind an interface. Binds to
        // GeminiProvider only when AI_PROVIDER=gemini AND a key is present;
        // otherwise NullAiProvider serves a graceful "AI disabled" state and
        // the capabilities endpoint hides AI affordances in the frontend.
        $this->app->bind(AiProvider::class, function ($app) {
            return config('jawara.ai.driver') === 'gemini' && config('jawara.ai.key') !== ''
                ? new GeminiProvider
                : new NullAiProvider;
        });
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // NFR-9: rate limiting for authentication and public submission endpoints.
        RateLimiter::for('auth', function (Request $request) {
            return [
                Limit::perMinute(10)->by($request->ip()),
                // Audit infra: per-credential cap — credential stuffing dari
                // banyak IP terhadap satu akun tetap terbatas.
                Limit::perMinute(5)->by('auth-cred|'.mb_strtolower((string) $request->input('email', $request->ip()))),
            ];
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

        // Tier 5: AI endpoints trigger paid LLM calls — burst cap per user on
        // top of the daily per-organization quota in AiQuotaService.
        RateLimiter::for('ai', function (Request $request) {
            return Limit::perMinute(10)->by('ai|'.($request->user()?->getAuthIdentifier() ?? $request->ip()));
        });

        // Audit HIGH: every authenticated write was previously unthrottled —
        // a stolen session/PAT could write (and fan out sync mail/broadcast)
        // at wire speed. Default cap for the whole sanctum surface; stricter
        // limiters (ai, inquiry) stack on top where configured.
        RateLimiter::for('api', function (Request $request) {
            return Limit::perMinute(60)->by($request->user()?->getAuthIdentifier() ?? $request->ip());
        });
    }
}
