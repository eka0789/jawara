<?php

namespace Tests\Feature\Api\V1;

use App\Enums\PurchaseOrderStatus;
use App\Enums\QuotationStatus;
use App\Enums\RfqStatus;
use App\Models\Organization;
use App\Models\OrganizationMember;
use App\Models\PurchaseOrder;
use App\Models\Quotation;
use App\Models\Rfq;
use App\Models\RfqInvitation;
use App\Models\RfqItem;
use App\Models\Role;
use App\Models\User;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Full procurement lifecycle per spec Phase 06:
 * RFQ → publish → quotation(s) → compare → accept (award) → PO → issue → acknowledge.
 * Engineering Gate: tenant isolation, state machine, financial snapshot,
 * idempotency, and concurrency acceptance.
 */
class ProcurementFlowTest extends TestCase
{
    use RefreshDatabase;

    private User $buyer;

    private User $buyerStaff;

    private User $supplier;

    private Organization $buyerOrg;

    private Organization $supplierOrg;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RoleSeeder::class);

        $this->buyer = User::factory()->create();
        $this->buyerOrg = Organization::factory()->create();
        $this->member($this->buyer, $this->buyerOrg, 'organization-owner');

        $this->buyerStaff = User::factory()->create();
        $this->member($this->buyerStaff, $this->buyerOrg, 'purchasing-staff');

        $this->supplier = User::factory()->create();
        $this->supplierOrg = Organization::factory()->create();
        $this->member($this->supplier, $this->supplierOrg, 'sales-manager');
    }

    private function member(User $user, Organization $organization, string $slug): void
    {
        OrganizationMember::create([
            'organization_id' => $organization->id,
            'user_id' => $user->id,
            'role_id' => Role::where('slug', $slug)->firstOrFail()->id,
            'status' => 'active',
            'joined_at' => now(),
        ]);
    }

    private function headers(Organization $org): array
    {
        return ['X-Organization-Id' => $org->id];
    }

    private function createPublishedRfq(): Rfq
    {
        $create = $this->actingAs($this->buyerStaff, 'sanctum')->postJson('/api/v1/rfqs', [
            'title' => 'Pengadaan Kardus Packaging',
            'description' => 'Butuh 5000 kardus',
            'quotation_deadline_at' => now()->addDays(7)->toIso8601String(),
            'items' => [
                ['product_name' => 'Kardus 40x30x30', 'quantity' => 5000, 'unit_of_measure' => 'pcs'],
                ['product_name' => 'Kardus 50x40x40', 'quantity' => 1000, 'unit_of_measure' => 'pcs'],
            ],
        ], $this->headers($this->buyerOrg));

        $create->assertCreated();

        $publish = $this->actingAs($this->buyerStaff, 'sanctum')
            ->postJson("/api/v1/rfqs/{$create->json('data.id')}/publish", [], $this->headers($this->buyerOrg));
        $publish->assertOk();

        return Rfq::findOrFail($create->json('data.id'));
    }

    public function test_full_procurement_lifecycle_completes(): void
    {
        $rfq = $this->createPublishedRfq();
        $rfqItems = RfqItem::where('rfq_id', $rfq->id)->orderBy('sort_order')->get();

        // Supplier sees the open RFQ in opportunities.
        $this->actingAs($this->supplier, 'sanctum')
            ->getJson('/api/v1/opportunities', $this->headers($this->supplierOrg))
            ->assertOk()
            ->assertJsonCount(1, 'data');

        // Supplier submits quotation.
        $submit = $this->actingAs($this->supplier, 'sanctum')->postJson("/api/v1/rfqs/{$rfq->id}/quotations", [
            'items' => [
                ['rfq_item_id' => $rfqItems[0]->id, 'unit_price' => '3500'],
                ['rfq_item_id' => $rfqItems[1]->id, 'unit_price' => '6000', 'description' => 'Dengan karton tebal'],
            ],
            'delivery_cost' => '500000',
            'lead_time_days' => 7,
            'terms' => 'Pembayaran 50% DP',
        ], $this->headers($this->supplierOrg));

        $submit->assertCreated();
        // 5000*3500 + 1000*6000 + 500000 = 24,000,000 (server-computed, AD-3)
        $this->assertSame('24000000.00', $submit->json('data.total_amount'));

        // Buyer compares and accepts.
        $accept = $this->actingAs($this->buyer, 'sanctum')
            ->postJson("/api/v1/quotations/{$submit->json('data.id')}/accept", [], $this->headers($this->buyerOrg));
        $accept->assertOk();

        $rfq->refresh();
        $this->assertSame(RfqStatus::Awarded, $rfq->status);

        // Immutable financial snapshot exists (AD-3).
        $this->assertNotNull($accept->json('data.snapshot'));
        $this->assertEqualsWithDelta(24000000.0, (float) $accept->json('data.snapshot.total_amount'), 0.001);

        // Buyer creates PO (separate document lifecycle, spec Phase 06).
        $poCreate = $this->actingAs($this->buyer, 'sanctum')
            ->postJson("/api/v1/quotations/{$submit->json('data.id')}/purchase-order", [], $this->headers($this->buyerOrg));
        $poCreate->assertCreated();

        $poId = $poCreate->json('data.id');
        $this->assertSame(PurchaseOrderStatus::Draft->value, $poCreate->json('data.status'));

        // PO advances: pending_approval → approved → issued → acknowledged → completed.
        $transition = $this->actingAs($this->buyer, 'sanctum')
            ->postJson("/api/v1/purchase-orders/{$poId}/transition", ['status' => 'pending_approval'], $this->headers($this->buyerOrg));
        $transition->assertOk();

        $transition = $this->actingAs($this->buyer, 'sanctum')
            ->postJson("/api/v1/purchase-orders/{$poId}/transition", ['status' => 'approved'], $this->headers($this->buyerOrg));
        $transition->assertOk();

        $transition = $this->actingAs($this->buyer, 'sanctum')
            ->postJson("/api/v1/purchase-orders/{$poId}/transition", ['status' => 'issued'], $this->headers($this->buyerOrg));
        $transition->assertOk();

        $transition = $this->actingAs($this->buyer, 'sanctum')
            ->postJson("/api/v1/purchase-orders/{$poId}/transition", ['status' => 'acknowledged'], $this->headers($this->buyerOrg));
        $transition->assertOk();

        $this->assertDatabaseHas('purchase_orders', ['id' => $poId, 'status' => 'acknowledged']);
        $this->assertDatabaseHas('audit_logs', ['action' => 'po.status_changed']);
    }

    public function test_accepting_quotation_does_not_create_completed_transaction(): void
    {
        $rfq = $this->createPublishedRfq();
        $rfqItem = RfqItem::where('rfq_id', $rfq->id)->first();

        $submit = $this->actingAs($this->supplier, 'sanctum')->postJson("/api/v1/rfqs/{$rfq->id}/quotations", [
            'items' => [['rfq_item_id' => $rfqItem->id, 'unit_price' => '1000']],
        ], $this->headers($this->supplierOrg));
        $submit->assertCreated();

        $this->actingAs($this->buyer, 'sanctum')
            ->postJson("/api/v1/quotations/{$submit->json('data.id')}/accept", [], $this->headers($this->buyerOrg))
            ->assertOk();

        // Accept alone must NOT produce an issued/completed PO (spec Phase 06).
        $this->assertDatabaseMissing('purchase_orders', [
            'quotation_id' => $submit->json('data.id'),
            'status' => PurchaseOrderStatus::Issued->value,
        ]);
    }

    public function test_supplier_cannot_quote_own_organization_rfq(): void
    {
        $rfq = $this->createPublishedRfq();
        $rfqItem = RfqItem::where('rfq_id', $rfq->id)->first();

        // Buyer org tries to quote its own RFQ.
        $this->actingAs($this->buyerStaff, 'sanctum')
            ->postJson("/api/v1/rfqs/{$rfq->id}/quotations", [
                'items' => [['rfq_item_id' => $rfqItem->id, 'unit_price' => '1000']],
            ], $this->headers($this->buyerOrg))
            ->assertUnprocessable();
    }

    public function test_cannot_submit_quotation_to_other_buyers_rfq_when_invited_only(): void
    {
        $rfq = $this->createPublishedRfq();
        $rfqItem = RfqItem::where('rfq_id', $rfq->id)->first();

        // Create an invitation for another supplier so this is NOT an open call.
        RfqInvitation::create([
            'rfq_id' => $rfq->id,
            'supplier_organization_id' => Organization::factory()->create()->id,
            'invited_by' => $this->buyer->id,
            'status' => 'sent',
        ]);

        // A third party that is not invited cannot submit.
        $third = User::factory()->create();
        $thirdOrg = Organization::factory()->create();
        $this->member($third, $thirdOrg, 'sales-manager');

        $this->actingAs($third, 'sanctum')
            ->postJson("/api/v1/rfqs/{$rfq->id}/quotations", [
                'items' => [['rfq_item_id' => $rfqItem->id, 'unit_price' => '1000']],
            ], $this->headers($thirdOrg))
            ->assertUnprocessable();
    }

    public function test_concurrent_accept_only_one_quotation_wins(): void
    {
        $rfq = $this->createPublishedRfq();
        $rfqItem = RfqItem::where('rfq_id', $rfq->id)->first();

        $otherSupplier = User::factory()->create();
        $otherSupplierOrg = Organization::factory()->create();
        $this->member($otherSupplier, $otherSupplierOrg, 'sales-manager');

        $q1 = $this->actingAs($this->supplier, 'sanctum')->postJson("/api/v1/rfqs/{$rfq->id}/quotations", [
            'items' => [['rfq_item_id' => $rfqItem->id, 'unit_price' => '9000']],
        ], $this->headers($this->supplierOrg));
        $q1->assertCreated();

        $q2 = $this->actingAs($otherSupplier, 'sanctum')->postJson("/api/v1/rfqs/{$rfq->id}/quotations", [
            'items' => [['rfq_item_id' => $rfqItem->id, 'unit_price' => '8500']],
        ], $this->headers($otherSupplierOrg));
        $q2->assertCreated();

        // Buyer accepts quotation 1; a second accept of quotation 2 must fail.
        $this->actingAs($this->buyer, 'sanctum')
            ->postJson("/api/v1/quotations/{$q1->json('data.id')}/accept", [], $this->headers($this->buyerOrg))
            ->assertOk();

        $this->actingAs($this->buyer, 'sanctum')
            ->postJson("/api/v1/quotations/{$q2->json('data.id')}/accept", [], $this->headers($this->buyerOrg))
            ->assertUnprocessable();

        $this->assertDatabaseHas('quotations', ['id' => $q1->json('data.id'), 'status' => QuotationStatus::Accepted->value]);
        $this->assertDatabaseHas('quotations', ['id' => $q2->json('data.id'), 'status' => QuotationStatus::Rejected->value]);
    }

    public function test_po_creation_is_idempotent_per_quotation(): void
    {
        $rfq = $this->createPublishedRfq();
        $rfqItem = RfqItem::where('rfq_id', $rfq->id)->first();

        $submit = $this->actingAs($this->supplier, 'sanctum')->postJson("/api/v1/rfqs/{$rfq->id}/quotations", [
            'items' => [['rfq_item_id' => $rfqItem->id, 'unit_price' => '1000']],
        ], $this->headers($this->supplierOrg));
        $submit->assertCreated();

        $this->actingAs($this->buyer, 'sanctum')
            ->postJson("/api/v1/quotations/{$submit->json('data.id')}/accept", [], $this->headers($this->buyerOrg))
            ->assertOk();

        $first = $this->actingAs($this->buyer, 'sanctum')
            ->postJson("/api/v1/quotations/{$submit->json('data.id')}/purchase-order", [], $this->headers($this->buyerOrg));
        $first->assertCreated();

        $second = $this->actingAs($this->buyer, 'sanctum')
            ->postJson("/api/v1/quotations/{$submit->json('data.id')}/purchase-order", [], $this->headers($this->buyerOrg));
        $second->assertCreated();

        $this->assertSame($first->json('data.id'), $second->json('data.id')); // same PO returned
        $this->assertSame(1, PurchaseOrder::where('quotation_id', $submit->json('data.id'))->count());
    }

    public function test_supplier_cannot_see_buyer_rfq_list(): void
    {
        $this->createPublishedRfq();

        // Supplier org sees zero RFQs in the buyer listing (tenant isolation, AD-1).
        $this->actingAs($this->supplier, 'sanctum')
            ->getJson('/api/v1/rfqs', $this->headers($this->supplierOrg))
            ->assertOk()
            ->assertJsonCount(0, 'data');
    }

    public function test_invalid_state_transition_is_rejected(): void
    {
        $rfq = $this->createPublishedRfq();

        // Cancelled RFQ cannot be closed (not a valid transition).
        $this->actingAs($this->buyer, 'sanctum')
            ->postJson("/api/v1/rfqs/{$rfq->id}/close", ['action' => 'cancel'], $this->headers($this->buyerOrg))
            ->assertOk();

        $this->actingAs($this->buyer, 'sanctum')
            ->postJson("/api/v1/rfqs/{$rfq->id}/close", ['action' => 'close'], $this->headers($this->buyerOrg))
            ->assertUnprocessable();
    }

    public function test_expired_quotation_deadline_blocks_submission(): void
    {
        $rfq = $this->createPublishedRfq();
        $rfq->update(['quotation_deadline_at' => now()->subDay()]);
        $rfqItem = RfqItem::where('rfq_id', $rfq->id)->first();

        $this->actingAs($this->supplier, 'sanctum')
            ->postJson("/api/v1/rfqs/{$rfq->id}/quotations", [
                'items' => [['rfq_item_id' => $rfqItem->id, 'unit_price' => '1000']],
            ], $this->headers($this->supplierOrg))
            ->assertUnprocessable();
    }
}
