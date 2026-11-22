<?php

namespace Tests\Feature\Domain\Billing;

use App\Domain\Billing\Contracts\PaymentProvider;
use App\Domain\Billing\Providers\MidtransProvider;
use App\Models\Organization;
use App\Models\Plan;
use App\Models\Subscription;
use App\Models\SubscriptionInvoice;
use Database\Seeders\PlanSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

/**
 * ROADMAP: Midtrans (Snap) driver behind the PaymentProvider abstraction —
 * payload shape, hosted-page instructions, and sha512 webhook verification.
 */
class MidtransProviderTest extends TestCase
{
    use RefreshDatabase;

    private SubscriptionInvoice $invoice;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(PlanSeeder::class);

        $org = Organization::factory()->create();
        $plan = Plan::where('slug', 'starter')->firstOrFail();
        $subscription = Subscription::create([
            'organization_id' => $org->id,
            'plan_id' => $plan->id,
            'status' => 'active',
        ]);
        $this->invoice = SubscriptionInvoice::create([
            'subscription_id' => $subscription->id,
            'number' => 'INV-202611-TEST01',
            'provider' => 'midtrans',
            'amount' => '99000',
            'currency' => 'IDR',
            'status' => 'pending',
            'expires_at' => now()->addDays(3),
        ]);
    }

    public function test_create_charge_returns_hosted_page_link(): void
    {
        config(['services.midtrans.server_key' => 'S_key_test']);

        Http::fake([
            'app.sandbox.midtrans.com/snap/v1/transactions' => Http::response([
                'token' => 'snap-token-1',
                'redirect_url' => 'https://app.sandbox.midtrans.com/snap/v2/vtweb/snap-token-1',
            ], 201),
        ]);

        $provider = new MidtransProvider;
        $this->assertSame('midtrans', $provider->key());

        $charge = $provider->createCharge($this->invoice);

        $this->assertSame('snap-token-1', $charge['provider_ref']);
        $this->assertStringContainsString('halaman pembayaran Midtrans', $charge['instructions']);
        $this->assertStringContainsString('vtweb/snap-token-1', $charge['instructions']);

        Http::assertSent(function ($request) {
            $payload = $request->data();

            return str_contains($request->url(), '/snap/v1/transactions')
                && $payload['transaction_details']['order_id'] === 'INV-202611-TEST01'
                && $payload['transaction_details']['gross_amount'] === 99000;
        });
    }

    public function test_create_charge_fails_closed_without_server_key(): void
    {
        config(['services.midtrans.server_key' => '']);

        $charge = (new MidtransProvider)->createCharge($this->invoice);

        $this->assertNull($charge['provider_ref']);
        $this->assertStringContainsString('tidak tersedia', $charge['instructions']);
        Http::assertNothingSent();
    }

    public function test_webhook_signature_is_verified_with_sha512(): void
    {
        config(['services.midtrans.server_key' => 'S_key_test']);

        $payload = json_encode([
            'order_id' => 'INV-202611-TEST01',
            'status_code' => '200',
            'gross_amount' => '99000.00',
            'transaction_status' => 'settlement',
            'signature_key' => hash('sha512', 'INV-202611-TEST01'.'200'.'99000.00'.'S_key_test'),
        ]);

        $this->assertTrue((new MidtransProvider)->verifyWebhook($payload, null));

        // Signature salah → ditolak (fail-closed).
        $tampered = json_decode($payload, true);
        $tampered['signature_key'] = strrev($tampered['signature_key']);
        $this->assertFalse((new MidtransProvider)->verifyWebhook(json_encode($tampered), null));

        // Body rusak / key kosong → ditolak.
        $this->assertFalse((new MidtransProvider)->verifyWebhook('bukan-json', null));
        config(['services.midtrans.server_key' => '']);
        $this->assertFalse((new MidtransProvider)->verifyWebhook($payload, null));

        // Kontrak: MidtransProvider adalah implementasi PaymentProvider.
        $this->assertInstanceOf(PaymentProvider::class, new MidtransProvider);
    }
}
