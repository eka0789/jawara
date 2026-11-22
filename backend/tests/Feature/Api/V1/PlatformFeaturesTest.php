<?php

namespace Tests\Feature\Api\V1;

use App\Models\AuditLog;
use App\Models\BusinessProfile;
use App\Models\BusinessVerification;
use App\Models\Organization;
use App\Models\OrganizationMember;
use App\Models\Plan;
use App\Models\Rfq;
use App\Models\Role;
use App\Models\Subscription;
use App\Models\User;
use Database\Seeders\BusinessCategorySeeder;
use Database\Seeders\PlanSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

/**
 * E7 Messaging, E8 Admin/Verification, E9 Billing, E10 Stats.
 * Platform staff (Super Admin, Moderator) live in the JAWARA Platform org.
 */
class PlatformFeaturesTest extends TestCase
{
    use RefreshDatabase;

    private User $buyer;

    private User $supplier;

    private User $moderator;

    private Organization $buyerOrg;

    private Organization $supplierOrg;

    private Organization $platformOrg;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RoleSeeder::class);
        $this->seed(BusinessCategorySeeder::class);
        $this->seed(PlanSeeder::class);

        $this->buyer = User::factory()->create();
        $this->buyerOrg = Organization::factory()->create();
        $this->member($this->buyer, $this->buyerOrg, 'organization-owner');

        $this->supplier = User::factory()->create();
        $this->supplierOrg = Organization::factory()->create();
        $this->member($this->supplier, $this->supplierOrg, 'sales-manager');

        // Platform staff (Super Admin) — member of JAWARA Platform org.
        $this->moderator = User::factory()->create();
        $this->platformOrg = Organization::firstOrCreate(
            ['slug' => 'jawara-platform'],
            ['name' => 'JAWARA Platform', 'organization_type' => 'company', 'status' => 'active'],
        );
        $this->member($this->moderator, $this->platformOrg, 'super-admin');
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

    // ─────────────────────────── E7 Messaging ───────────────────────────

    public function test_buyer_and_supplier_exchange_messages_with_notifications(): void
    {
        $start = $this->actingAs($this->buyer, 'sanctum')->postJson('/api/v1/conversations', [
            'supplier_organization_id' => $this->supplierOrg->id,
        ], $this->headers($this->buyerOrg));
        $start->assertCreated();
        $conversationId = $start->json('data.id');

        $send = $this->actingAs($this->buyer, 'sanctum')->postJson("/api/v1/conversations/{$conversationId}/messages", [
            'body' => 'Halo, tersedia untuk pengiriman ke Solo?',
        ], $this->headers($this->buyerOrg));
        $send->assertCreated();

        // Supplier received a notification (FR-7).
        $this->actingAs($this->supplier, 'sanctum')
            ->getJson('/api/v1/notifications/unread-count')
            ->assertOk()
            ->assertJsonPath('data.count', 1);

        // Supplier can read and reply.
        $messages = $this->actingAs($this->supplier, 'sanctum')
            ->getJson("/api/v1/conversations/{$conversationId}/messages", $this->headers($this->supplierOrg));
        $messages->assertOk()->assertJsonCount(1, 'data');

        $this->actingAs($this->supplier, 'sanctum')->postJson("/api/v1/conversations/{$conversationId}/messages", [
            'body' => 'Tersedia, lead time 3 hari.',
        ], $this->headers($this->supplierOrg))->assertCreated();

        // Third party cannot access the conversation (AD-1).
        $third = User::factory()->create();
        $thirdOrg = Organization::factory()->create();
        $this->member($third, $thirdOrg, 'sales-manager');

        $this->actingAs($third, 'sanctum')
            ->getJson("/api/v1/conversations/{$conversationId}/messages", $this->headers($thirdOrg))
            ->assertNotFound();
    }

    public function test_message_attachment_is_stored_privately(): void
    {
        Storage::fake('private');

        $start = $this->actingAs($this->buyer, 'sanctum')->postJson('/api/v1/conversations', [
            'supplier_organization_id' => $this->supplierOrg->id,
        ], $this->headers($this->buyerOrg));
        $conversationId = $start->json('data.id');

        $response = $this->actingAs($this->buyer, 'sanctum')
            ->post("/api/v1/conversations/{$conversationId}/messages", [
                'body' => 'Berikut spesifikasi.',
                'attachment' => UploadedFile::fake()->create('spec.pdf', 200, 'application/pdf'),
            ], $this->headers($this->buyerOrg));

        $response->assertCreated();

        $attachment = $response->json('data.attachments.0');
        $this->assertNotNull($attachment);
        Storage::disk('private')->assertExists($attachment['path']); // AD-11

        // Audit UI/UX 2026-11-22: peserta dapat mengunduh lampiran via
        // endpoint berotorisasi; pihak ketiga tidak (AD-1).
        $attachmentId = $attachment['id'];
        $this->actingAs($this->supplier, 'sanctum')
            ->get("/api/v1/conversations/{$conversationId}/attachments/{$attachmentId}", $this->headers($this->supplierOrg))
            ->assertOk();

        $third = User::factory()->create();
        $thirdOrg = Organization::factory()->create();
        $this->member($third, $thirdOrg, 'sales-manager');

        $this->actingAs($third, 'sanctum')
            ->get("/api/v1/conversations/{$conversationId}/attachments/{$attachmentId}", $this->headers($thirdOrg))
            ->assertNotFound();
    }

    // ─────────────────────── E8 Admin & Verification ────────────────────

    public function test_moderator_processes_verification_workflow(): void
    {
        Storage::fake('private');

        $profile = BusinessProfile::factory()->create(['status' => 'published']);

        // Owner submits document (as buyer org).
        BusinessVerification::create([
            'organization_id' => $this->buyerOrg->id,
            'business_profile_id' => $profile->id,
            'submitted_by' => $this->buyer->id,
            'status' => 'pending',
            'document_type' => 'nib',
            'document_path' => 'verification-docs/test/nib.pdf',
        ]);
        Storage::disk('private')->put('verification-docs/test/nib.pdf', 'fake-document');

        $queue = $this->actingAs($this->moderator, 'sanctum')
            ->getJson('/api/v1/admin/verifications?status=pending', $this->headers($this->platformOrg));
        $queue->assertOk()->assertJsonCount(1, 'data');
        $verificationId = $queue->json('data.0.id');

        // under_review → verified.
        $this->actingAs($this->moderator, 'sanctum')
            ->postJson("/api/v1/admin/verifications/{$verificationId}/review", ['action' => 'under_review'], $this->headers($this->platformOrg))
            ->assertOk();

        $review = $this->actingAs($this->moderator, 'sanctum')
            ->postJson("/api/v1/admin/verifications/{$verificationId}/review", [
                'action' => 'approve',
                'notes' => 'Dokumen NIB valid.',
            ], $this->headers($this->platformOrg));
        $review->assertOk();

        $this->assertDatabaseHas('business_profiles', ['id' => $profile->id, 'verification_status' => 'verified']);
        $this->assertDatabaseHas('moderation_actions', ['action' => 'verification.verified']);
        $this->assertDatabaseHas('audit_logs', ['action' => 'verification.verified']);
    }

    public function test_moderator_cannot_approve_own_submission(): void
    {
        Storage::fake('private');

        $profile = BusinessProfile::factory()->create();

        $verification = BusinessVerification::create([
            'organization_id' => $this->buyerOrg->id,
            'business_profile_id' => $profile->id,
            'submitted_by' => $this->moderator->id, // submitted by the same moderator
            'status' => 'pending',
            'document_type' => 'nib',
        ]);

        $this->actingAs($this->moderator, 'sanctum')
            ->postJson("/api/v1/admin/verifications/{$verification->id}/review", ['action' => 'approve'], $this->headers($this->platformOrg))
            ->assertUnprocessable();
    }

    public function test_non_moderator_cannot_access_admin_endpoints(): void
    {
        $this->actingAs($this->buyer, 'sanctum')
            ->getJson('/api/v1/admin/overview', $this->headers($this->buyerOrg))
            ->assertForbidden();
    }

    public function test_moderator_can_suspend_and_reinstate_organization(): void
    {
        $this->actingAs($this->moderator, 'sanctum')
            ->postJson("/api/v1/admin/organizations/{$this->supplierOrg->id}/status", [
                'status' => 'suspended',
                'reason' => 'Pelanggaran aturan platform',
            ], $this->headers($this->platformOrg))
            ->assertOk();

        $this->assertDatabaseHas('organizations', ['id' => $this->supplierOrg->id, 'status' => 'suspended']);
        $this->assertDatabaseHas('audit_logs', ['action' => 'organization.status_changed']);

        $this->actingAs($this->moderator, 'sanctum')
            ->postJson("/api/v1/admin/organizations/{$this->supplierOrg->id}/status", [
                'status' => 'active',
            ], $this->headers($this->platformOrg))
            ->assertOk();
    }

    public function test_audit_log_viewer_is_available(): void
    {
        AuditLog::create([
            'actor_user_id' => $this->buyer->id,
            'organization_id' => $this->buyerOrg->id,
            'action' => 'rfq.published',
            'subject_type' => Rfq::class,
            'subject_id' => '00000000-0000-0000-0000-000000000000',
        ]);

        $this->actingAs($this->moderator, 'sanctum')
            ->getJson('/api/v1/admin/audit-logs?action=rfq', $this->headers($this->platformOrg))
            ->assertOk()
            ->assertJsonCount(1, 'data');
    }

    // ─────────────────────────── E9 Billing ─────────────────────────────

    public function test_organization_can_subscribe_to_starter_plan_via_manual_confirmation(): void
    {
        $subscribe = $this->actingAs($this->buyer, 'sanctum')->postJson('/api/v1/billing/subscribe', [
            'plan_slug' => 'starter',
        ], $this->headers($this->buyerOrg));

        $subscribe->assertCreated();
        $invoiceId = $subscribe->json('data.invoice.id');
        $this->assertSame('pending', $subscribe->json('data.invoice.status'));
        $this->assertStringContainsString('BCA', $subscribe->json('instructions'));

        // Frontend status cannot activate: subscription is pending_payment.
        $this->assertDatabaseHas('subscriptions', [
            'organization_id' => $this->buyerOrg->id,
            'status' => 'pending_payment',
        ]);

        // Admin confirms → subscription active with period end (+1 month).
        $confirm = $this->actingAs($this->moderator, 'sanctum')
            ->postJson("/api/v1/billing/invoices/{$invoiceId}/confirm", [], $this->headers($this->platformOrg));
        $confirm->assertOk();

        $this->assertDatabaseHas('subscriptions', [
            'organization_id' => $this->buyerOrg->id,
            'status' => 'active',
        ]);
        $this->assertDatabaseHas('subscription_invoices', ['id' => $invoiceId, 'status' => 'paid']);
        $this->assertDatabaseHas('payments', ['invoice_id' => $invoiceId, 'status' => 'paid']);
    }

    public function test_free_plan_activates_immediately(): void
    {
        $subscribe = $this->actingAs($this->supplier, 'sanctum')->postJson('/api/v1/billing/subscribe', [
            'plan_slug' => 'free',
        ], $this->headers($this->supplierOrg));

        $subscribe->assertCreated();
        $this->assertNull($subscribe->json('data.invoice')); // no invoice for free
        $this->assertDatabaseHas('subscriptions', [
            'organization_id' => $this->supplierOrg->id,
            'status' => 'active',
        ]);
    }

    public function test_rfq_monthly_limit_is_enforced_for_free_plan(): void
    {
        // Subscribe free plan (limit 5 RFQ/month per PlanSeeder).
        $this->actingAs($this->supplier, 'sanctum')->postJson('/api/v1/billing/subscribe', [
            'plan_slug' => 'free',
        ], $this->headers($this->supplierOrg));

        // Create 5 RFQs as the supplier org.
        for ($i = 0; $i < 5; $i++) {
            $this->actingAs($this->supplier, 'sanctum')->postJson('/api/v1/rfqs', [
                'title' => "RFQ ke-{$i}",
                'items' => [['product_name' => 'Item', 'quantity' => 1, 'unit_of_measure' => 'pcs']],
            ], $this->headers($this->supplierOrg))->assertCreated();
        }

        // The 6th must be blocked by the entitlement (Phase 09).
        $response = $this->actingAs($this->supplier, 'sanctum')->postJson('/api/v1/rfqs', [
            'title' => 'RFQ ke-6',
            'items' => [['product_name' => 'Item', 'quantity' => 1, 'unit_of_measure' => 'pcs']],
        ], $this->headers($this->supplierOrg));

        $response->assertUnprocessable();
        $this->assertStringContainsString('Batas RFQ', $response->json('message'));
    }

    public function test_webhook_rejects_invalid_signature(): void
    {
        $response = $this->postJson('/api/v1/webhooks/payments', [
            'invoice_number' => 'INV-202601-XXXXXX',
            'status' => 'PAID',
        ], ['X-Webhook-Signature' => 'garbage']);

        $response->assertStatus(401);
    }

    // ─────────────────────────── E10 Stats ──────────────────────────────

    public function test_public_stats_expose_counts_only(): void
    {
        $response = $this->getJson('/api/v1/stats');

        $response->assertOk()
            ->assertJsonStructure(['data' => ['organizations', 'verified_organizations', 'published_profiles', 'published_products', 'open_rfqs']])
            ->assertJsonMissing(['email']);
    }

    public function test_admin_analytics_return_kpis(): void
    {
        $this->actingAs($this->moderator, 'sanctum')
            ->getJson('/api/v1/admin/analytics', $this->headers($this->platformOrg))
            ->assertOk()
            ->assertJsonStructure(['data' => ['users', 'organizations', 'rfq_volume_by_status']]);
    }
}
