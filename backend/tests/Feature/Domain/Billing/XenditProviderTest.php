<?php

namespace Tests\Feature\Domain\Billing;

use App\Domain\Billing\Providers\XenditProvider;
use App\Models\Organization;
use App\Models\Plan;
use App\Models\Subscription;
use App\Models\SubscriptionInvoice;
use Database\Seeders\PlanSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

/**
 * Regresi (audit fitur 2026-11-22): XenditProvider::createCharge memanggil
 * withBasicAuth dengan jumlah argumen yang salah — crash saat driver
 * diaktifkan. Tidak ada test yang menjangkaunya sebelumnya.
 */
class XenditProviderTest extends TestCase
{
    use RefreshDatabase;

    public function test_create_charge_returns_invoice_url(): void
    {
        $this->seed(PlanSeeder::class);

        config(['services.xendit.secret_key' => 'xnd_key_test']);

        Http::fake([
            'api.xendit.co/v2/invoices' => Http::response([
                'id' => 'inv-xd-1',
                'invoice_url' => 'https://invoice.xendit.co/ro/inv-xd-1',
            ], 201),
        ]);

        $org = Organization::factory()->create();
        $subscription = Subscription::create([
            'organization_id' => $org->id,
            'plan_id' => Plan::where('slug', 'starter')->firstOrFail()->id,
            'status' => 'active',
        ]);
        $invoice = SubscriptionInvoice::create([
            'subscription_id' => $subscription->id,
            'number' => 'INV-202611-XT01',
            'provider' => 'xendit',
            'amount' => '99000',
            'currency' => 'IDR',
            'status' => 'pending',
            'expires_at' => now()->addDays(3),
        ]);

        $charge = (new XenditProvider)->createCharge($invoice);

        $this->assertSame('inv-xd-1', $charge['provider_ref']);
        $this->assertStringContainsString('Xendit', $charge['instructions']);

        Http::assertSent(function ($request) {
            return $request->url() === 'https://api.xendit.co/v2/invoices'
                && $request->data()['external_id'] === 'INV-202611-XT01';
        });
    }

    public function test_create_charge_fails_closed_without_secret(): void
    {
        $this->seed(PlanSeeder::class);

        config(['services.xendit.secret_key' => '']);

        $org = Organization::factory()->create();
        $subscription = Subscription::create([
            'organization_id' => $org->id,
            'plan_id' => Plan::where('slug', 'starter')->firstOrFail()->id,
            'status' => 'active',
        ]);
        $invoice = SubscriptionInvoice::create([
            'subscription_id' => $subscription->id,
            'number' => 'INV-202611-XT02',
            'provider' => 'xendit',
            'amount' => '99000',
            'currency' => 'IDR',
            'status' => 'pending',
            'expires_at' => now()->addDays(3),
        ]);

        $charge = (new XenditProvider)->createCharge($invoice);

        $this->assertNull($charge['provider_ref']);
        Http::assertNothingSent();
    }
}
