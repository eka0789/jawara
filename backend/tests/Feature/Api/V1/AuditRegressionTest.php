<?php

namespace Tests\Feature\Api\V1;

use App\Models\AuditLog;
use App\Models\Organization;
use App\Models\OrganizationMember;
use App\Models\Quotation;
use App\Models\Rfq;
use App\Models\Role;
use App\Models\User;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Regresi temuan audit QA 2026-11-24 (RBAC/tenant-isolation + per-role flow):
 *
 *  P1#1 GET /quotations 500 — Quotation tidak meng-override
 *       organizationForeignKey (kolom sebenarnya supplier_organization_id).
 *  P1#2 RFQ cancel 500 — audit_logs.subject_id bigint padahal subject UUID.
 *  P1#3 Owner invite role platform 500 — InvalidArgumentException tak ditangkap.
 *  P2#1 API tanpa header Accept menghasilkan 500 HTML, bukan 401 JSON.
 *  P2#2 Validasi berjalan sebelum otorisasi (bocor skema ke peran tanpa izin).
 *  P2#3 Penolakan peran pada profil bisnis memakai amplop 422, bukan 403.
 */
class AuditRegressionTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RoleSeeder::class);
    }

    private function member(User $user, Organization $org, string $roleSlug): void
    {
        OrganizationMember::create([
            'organization_id' => $org->id,
            'user_id' => $user->id,
            'role_id' => Role::where('slug', $roleSlug)->firstOrFail()->id,
            'status' => 'active',
            'joined_at' => now(),
        ]);
    }

    /** @return array{0: Organization, 1: User, 2: Organization, 3: User} */
    private function procurementPair(): array
    {
        $buyerOrg = Organization::factory()->create();
        $buyer = User::factory()->create();
        $this->member($buyer, $buyerOrg, 'organization-owner');

        $supplierOrg = Organization::factory()->create();
        $supplier = User::factory()->create();
        $this->member($supplier, $supplierOrg, 'organization-owner');

        return [$buyerOrg, $buyer, $supplierOrg, $supplier];
    }

    private function publishedRfq(Organization $buyerOrg, User $buyer): string
    {
        $create = $this->actingAs($buyer, 'sanctum')->postJson('/api/v1/rfqs', [
            'title' => 'Pengadaan Regresi Audit',
            'items' => [
                ['product_name' => 'Item Audit', 'quantity' => 10, 'unit_of_measure' => 'pcs'],
            ],
        ], ['X-Organization-Id' => $buyerOrg->id])->assertCreated();

        $rfqId = $create->json('data.id');

        $this->actingAs($buyer, 'sanctum')
            ->postJson("/api/v1/rfqs/{$rfqId}/publish", [], ['X-Organization-Id' => $buyerOrg->id])
            ->assertOk();

        return $rfqId;
    }

    public function test_quotations_index_is_scoped_to_supplier_organization(): void
    {
        [$buyerOrg, $buyer, $supplierOrg, $supplier] = $this->procurementPair();
        $rfqId = $this->publishedRfq($buyerOrg, $buyer);

        $rfqItemId = Rfq::findOrFail($rfqId)->items()->firstOrFail()->id;

        $this->actingAs($supplier, 'sanctum')->postJson("/api/v1/rfqs/{$rfqId}/quotations", [
            'items' => [['rfq_item_id' => $rfqItemId, 'unit_price' => 125000]],
        ], ['X-Organization-Id' => $supplierOrg->id])->assertCreated();

        // P1#1: endpoint ini sebelumnya 500 karena scope memakai kolom
        // organization_id yang tidak ada pada tabel quotations.
        $list = $this->actingAs($supplier, 'sanctum')
            ->getJson('/api/v1/quotations', ['X-Organization-Id' => $supplierOrg->id]);

        $list->assertOk();
        $this->assertCount(1, $list->json('data'));
        $this->assertSame($rfqId, $list->json('data.0.rfq_id'));

        // Isolasi tenant: buyer TIDAK boleh melihat penawaran supplier.
        $buyerList = $this->actingAs($buyer, 'sanctum')
            ->getJson('/api/v1/quotations', ['X-Organization-Id' => $buyerOrg->id]);

        $buyerList->assertOk();
        $this->assertCount(0, $buyerList->json('data'));

        // Detail lintas tenant → 404 (bukan 200 dengan data).
        $quotationId = Quotation::firstOrFail()->id;
        $this->actingAs($buyer, 'sanctum')
            ->getJson("/api/v1/quotations/{$quotationId}", ['X-Organization-Id' => $buyerOrg->id])
            ->assertNotFound();
    }

    public function test_rfq_cancel_writes_audit_log_with_uuid_subject(): void
    {
        [$buyerOrg, $buyer] = $this->procurementPair();
        $rfqId = $this->publishedRfq($buyerOrg, $buyer);

        $this->actingAs($buyer, 'sanctum')
            ->postJson("/api/v1/rfqs/{$rfqId}/close", ['action' => 'cancel'], ['X-Organization-Id' => $buyerOrg->id])
            ->assertOk();

        $log = AuditLog::where('action', 'rfq.cancelled')->firstOrFail();

        // P1#2: subject_id harus UUID RFQ — kolom bigint membuat penulisan
        // gagal di MySQL/MariaDB (audit rollback → endpoint 500).
        $this->assertSame($rfqId, $log->subject_id);
    }

    public function test_inviting_platform_role_is_rejected_as_validation_error(): void
    {
        $org = Organization::factory()->create();
        $owner = User::factory()->create();
        $this->member($owner, $org, 'organization-owner');

        $superAdminRoleId = Role::where('slug', 'super-admin')->firstOrFail()->id;

        // P1#3: dulu 500 (InvalidArgumentException tidak ditangkap controller).
        $this->actingAs($owner, 'sanctum')
            ->postJson("/api/v1/organizations/{$org->id}/members/invite", [
                'email' => 'kandidat@jawara.test',
                'role_id' => $superAdminRoleId,
            ], ['X-Organization-Id' => $org->id])
            ->assertUnprocessable()
            ->assertJsonPath('errors.role_id.0', 'Peran tersebut tidak dapat diberikan pada tingkat organisasi.');
    }

    public function test_invite_authorization_precedes_validation(): void
    {
        $org = Organization::factory()->create();
        $staff = User::factory()->create();
        $this->member($staff, $org, 'sales-staff'); // rank 2 < management 4

        // P2#2: body invalid TIDAK boleh membocorkan skema validasi — gate
        // peran harus menang lebih dulu (403, bukan 422).
        $this->actingAs($staff, 'sanctum')
            ->postJson("/api/v1/organizations/{$org->id}/members/invite", [], ['X-Organization-Id' => $org->id])
            ->assertForbidden();

        $owner = User::factory()->create();
        $this->member($owner, $org, 'organization-owner');

        $memberId = OrganizationMember::where('user_id', $staff->id)->value('id');

        $this->actingAs($staff, 'sanctum')
            ->patchJson("/api/v1/organizations/{$org->id}/members/{$memberId}/role", [], ['X-Organization-Id' => $org->id])
            ->assertForbidden();
    }

    public function test_api_error_without_accept_header_is_json_not_html(): void
    {
        // P2#1: klien non-browser (curl/mobile) tanpa Accept header harus dapat
        // 401 JSON — sebelumnya 500 HTML karena redirect ke route('login').
        $response = $this->withHeaders(['Accept' => '*/*'])->get('/api/v1/auth/me');

        $response->assertUnauthorized();
        $this->assertStringContainsString('application/json', (string) $response->headers->get('Content-Type'));
    }

    public function test_admin_featured_product_persists_and_leads_public_catalog(): void
    {
        // P1#4 (temuan probe audit): featured_until tidak ada di $fillable
        // Product → mass-assignment membuang nilainya, endpoint 500, dan fitur
        // featured listing tidak pernah bisa aktif.
        $platform = Organization::firstOrCreate(
            ['slug' => 'jawara-platform'],
            ['name' => 'JAWARA Platform', 'organization_type' => 'company', 'status' => 'active'],
        );
        $admin = User::factory()->create();
        $this->member($admin, $platform, 'super-admin');

        $supplierOrg = Organization::factory()->create();
        $seller = User::factory()->create();
        $this->member($seller, $supplierOrg, 'organization-owner');

        $productId = $this->actingAs($seller, 'sanctum')->postJson('/api/v1/catalog/products', [
            'name' => 'Produk Unggulan Audit',
            'price' => '99000',
            'unit_of_measure' => 'pcs',
            'status' => 'published',
        ], ['X-Organization-Id' => $supplierOrg->id])->assertCreated()->json('data.id');

        $feature = $this->actingAs($admin, 'sanctum')
            ->postJson("/api/v1/admin/products/{$productId}/feature", ['days' => 14], ['X-Organization-Id' => $platform->id]);

        $feature->assertOk();
        $this->assertNotNull($feature->json('data.featured_until'));

        $catalog = $this->getJson('/api/v1/products')->assertOk();

        $this->assertSame($productId, $catalog->json('data.0.id'));
        $this->assertTrue($catalog->json('data.0.featured'));
    }
}
