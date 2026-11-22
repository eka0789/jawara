<?php

use App\Http\Controllers\Api\V1\Admin\AdminController;
use App\Http\Controllers\Api\V1\AiController;
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\AwardController;
use App\Http\Controllers\Api\V1\BillingController;
use App\Http\Controllers\Api\V1\BusinessInteractionController;
use App\Http\Controllers\Api\V1\BusinessProfileController;
use App\Http\Controllers\Api\V1\CatalogController;
use App\Http\Controllers\Api\V1\ConversationController;
use App\Http\Controllers\Api\V1\DirectoryController;
use App\Http\Controllers\Api\V1\HealthController;
use App\Http\Controllers\Api\V1\NotificationController;
use App\Http\Controllers\Api\V1\OrgAnalyticsController;
use App\Http\Controllers\Api\V1\OrganizationController;
use App\Http\Controllers\Api\V1\PaymentWebhookController;
use App\Http\Controllers\Api\V1\PublicCatalogController;
use App\Http\Controllers\Api\V1\QuotationController;
use App\Http\Controllers\Api\V1\ReportController;
use App\Http\Controllers\Api\V1\ReviewController;
use App\Http\Controllers\Api\V1\RfqController;
use App\Http\Controllers\Api\V1\StatsController;
use App\Models\ProductCategory;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    Route::get('/health', HealthController::class)->name('health');

    // Public auth endpoints (FR-1). Rate limited per NFR-9.
    Route::middleware('throttle:auth')->group(function () {
        Route::post('/auth/register', [AuthController::class, 'register']);
        Route::post('/auth/login', [AuthController::class, 'login']);
        Route::post('/auth/password/forgot', [AuthController::class, 'sendResetLink']);
        Route::post('/auth/password/reset', [AuthController::class, 'resetPassword']);
    });

    // Audit HIGH: default throttle for the whole authenticated surface
    // (60/min/user); stricter limiters stack where configured.
    Route::middleware(['auth:sanctum', 'throttle:api'])->group(function () {
        // Notifications are user-scoped, not organization-scoped (FR-7).
        Route::get('/notifications', [NotificationController::class, 'index']);
        Route::get('/notifications/unread-count', [NotificationController::class, 'unreadCount']);
        Route::post('/notifications/{id}/read', [NotificationController::class, 'markRead']);
        Route::post('/notifications/read-all', [NotificationController::class, 'markAllRead']);

        // Tier 1: follow + reviews (user-scoped, no org context needed).
        Route::post('/businesses/{slug}/follow', [BusinessInteractionController::class, 'follow']);
        Route::delete('/businesses/{slug}/follow', [BusinessInteractionController::class, 'unfollow']);
        Route::post('/businesses/{slug}/reviews', [ReviewController::class, 'store']);
        Route::delete('/businesses/{slug}/reviews', [ReviewController::class, 'destroy']);

        Route::post('/auth/logout', [AuthController::class, 'logout']);
        Route::get('/auth/me', [AuthController::class, 'me']);
        // GDPR: portabilitas + penghapusan akun (dengan konfirmasi password).
        Route::get('/auth/me/export', [AuthController::class, 'exportData']);
        Route::delete('/auth/me', [AuthController::class, 'destroyAccount']);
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
        Route::delete('/organizations/{id}/invitations/{invitationId}', [OrganizationController::class, 'revokeInvitation'])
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

            // RFQ (buyer side, FR-6).
            Route::get('/rfqs', [RfqController::class, 'index']);
            Route::post('/rfqs', [RfqController::class, 'store']);
            Route::get('/rfqs/{id}', [RfqController::class, 'show']);
            Route::patch('/rfqs/{id}', [RfqController::class, 'update']);
            Route::post('/rfqs/{id}/publish', [RfqController::class, 'publish']);
            Route::post('/rfqs/{id}/close', [RfqController::class, 'close']);
            Route::post('/rfqs/{id}/invite', [RfqController::class, 'invite']);

            // Award & PO (buyer side, FR-6).
            Route::post('/quotations/{quotationId}/accept', [AwardController::class, 'acceptQuotation']);
            Route::post('/quotations/{quotationId}/reject', [AwardController::class, 'rejectQuotation']);
            Route::post('/quotations/{quotationId}/purchase-order', [AwardController::class, 'createPurchaseOrder']);
            Route::get('/purchase-orders', [AwardController::class, 'purchaseOrders']);
            Route::get('/purchase-orders/{id}', [AwardController::class, 'showPurchaseOrder']);
            Route::post('/purchase-orders/{id}/transition', [AwardController::class, 'transitionPurchaseOrder']);

            // Quotations (supplier side, FR-6).
            Route::get('/opportunities', [QuotationController::class, 'openRfqs']);
            Route::get('/quotations', [QuotationController::class, 'index']);
            Route::get('/quotations/{id}', [QuotationController::class, 'show']);
            Route::post('/rfqs/{rfqId}/quotations', [QuotationController::class, 'submit']);
            Route::post('/quotations/{id}/withdraw', [QuotationController::class, 'withdraw']);

            // Tier 1: connections + org analytics (org context required).
            Route::post('/businesses/{slug}/connections', [BusinessInteractionController::class, 'connect']);
            Route::post('/connections', [BusinessInteractionController::class, 'connectById']);
            Route::get('/connections', [BusinessInteractionController::class, 'myConnections']);
            Route::post('/connections/{id}/respond', [BusinessInteractionController::class, 'respond']);
            Route::get('/analytics/stats', [OrgAnalyticsController::class, 'stats']);

            // Tier 5 (JAWARA Pintar): AI behind AiProvider + daily org quotas.
            Route::middleware('throttle:ai')->group(function () {
                Route::get('/ai/capabilities', [AiController::class, 'capabilities']);
                Route::post('/ai/rfq-draft', [AiController::class, 'rfqDraft']);
                Route::post('/ai/products/description', [AiController::class, 'productDescription']);
                Route::post('/ai/assistant/chat', [AiController::class, 'assistantChat']);
                Route::post('/ai/rfqs/{rfqId}/quotation-insights', [AiController::class, 'quotationInsights']);
            });

            // Catalog management (FR-5).
            Route::get('/catalog', [CatalogController::class, 'index']);
            Route::post('/catalog/products', [CatalogController::class, 'storeProduct']);
            Route::patch('/catalog/products/{id}', [CatalogController::class, 'updateProduct']);
            Route::post('/catalog/products/{id}/archive', [CatalogController::class, 'archiveProduct']);
            // FR-5 gap closure: supplier-side images & variants (write side).
            Route::post('/catalog/products/{id}/images', [CatalogController::class, 'storeProductImage']);
            Route::delete('/catalog/products/{id}/images/{imageId}', [CatalogController::class, 'destroyProductImage']);
            Route::post('/catalog/products/{id}/variants', [CatalogController::class, 'storeProductVariant']);
            Route::delete('/catalog/products/{id}/variants/{variantId}', [CatalogController::class, 'destroyProductVariant']);
            Route::post('/catalog/services', [CatalogController::class, 'storeService']);
            Route::patch('/catalog/services/{id}', [CatalogController::class, 'updateService']);

            // Messaging (FR-7).
            Route::get('/conversations', [ConversationController::class, 'index']);
            Route::post('/conversations', [ConversationController::class, 'store']);
            Route::get('/conversations/{id}', [ConversationController::class, 'show']);
            Route::get('/conversations/{id}/messages', [ConversationController::class, 'messages']);
            Route::post('/conversations/{id}/messages', [ConversationController::class, 'send']);
            Route::post('/conversations/{id}/read', [ConversationController::class, 'markRead']);
            Route::get('/conversations/{id}/attachments/{attachmentId}', [ConversationController::class, 'downloadAttachment']);

            // Billing (Phase 09).
            Route::get('/billing', [BillingController::class, 'current']);
            Route::post('/billing/subscribe', [BillingController::class, 'subscribe']);
            Route::post('/billing/cancel', [BillingController::class, 'cancel']);
            Route::post('/billing/invoices/{invoiceId}/confirm', [BillingController::class, 'confirmInvoice'])
                ->middleware('platform.role');
        });

        // Platform administration (FR-8, spec Phase 08).
        Route::middleware(['org.member', 'platform.role'])->prefix('admin')->group(function () {
            Route::get('/overview', [AdminController::class, 'overview']);
            Route::get('/verifications', [AdminController::class, 'verifications']);
            Route::post('/verifications/{id}/review', [AdminController::class, 'reviewVerification']);
            Route::get('/verifications/{id}/document', [AdminController::class, 'downloadVerificationDocument']);
            Route::get('/organizations', [AdminController::class, 'organizations']);
            Route::post('/organizations/{id}/status', [AdminController::class, 'setOrganizationStatus']);
            Route::get('/reports', [AdminController::class, 'reports']);
            Route::post('/reports/{id}/resolve', [AdminController::class, 'resolveReport']);
            Route::get('/audit-logs', [AdminController::class, 'auditLogs']);
            Route::get('/analytics', [StatsController::class, 'admin']);
            // Tier 2: featured listing (revenue stream #2, admin-managed MVP).
            Route::post('/products/{id}/feature', [AdminController::class, 'featureProduct']);
        });
    });

    // Public catalog (FR-5) — no auth, published listings only (H7: throttled).
    Route::middleware('throttle:public')->group(function () {
        Route::get('/products', [PublicCatalogController::class, 'index']);
        Route::get('/products/{slug}', [PublicCatalogController::class, 'show']);
        Route::get('/storefront/{orgSlug}', [PublicCatalogController::class, 'storefront']);
    });
    Route::post('/inquiries', [PublicCatalogController::class, 'submitInquiry'])
        ->middleware('throttle:inquiry');

    // FR-8 gap closure: report creation (guest diperbolehkan, throttle:api).
    Route::post('/reports', [ReportController::class, 'store'])->middleware('throttle:api');
    Route::get('/product-categories', function () {
        return response()->json(['data' => ProductCategory::orderBy('name')->get(['id', 'name', 'slug'])]);
    });

    // Public directory (FR-4) — no auth, published profiles only (H7: throttled).
    Route::middleware('throttle:public')->group(function () {
        Route::get('/directory', [DirectoryController::class, 'index']);
        Route::get('/directory/autocomplete', [DirectoryController::class, 'autocomplete']);
        Route::get('/directory/categories', [DirectoryController::class, 'categories']);
        Route::get('/directory/locations', [DirectoryController::class, 'locations']);
        Route::get('/directory/{slug}', [DirectoryController::class, 'show'])->where('slug', '.*');
    });

    // Public stats (FR-9) + plans listing (H7: throttled).
    Route::middleware('throttle:public')->group(function () {
        Route::get('/stats', [StatsController::class, 'public']);
        Route::get('/plans', [BillingController::class, 'plans']);
        // Tier 1: public reviews listing.
        Route::get('/businesses/{slug}/reviews', [ReviewController::class, 'index']);
    });

    // Tier 3: referral landing resolution (public, throttled).
    Route::get('/referrals/{code}', [OrganizationController::class, 'resolveReferral'])->middleware('throttle:public');

    // Payment webhook (Phase 09) — signature verified inside; throttled.
    Route::post('/webhooks/payments', PaymentWebhookController::class)
        ->middleware('throttle:webhook');
});
