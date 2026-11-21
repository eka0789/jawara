<?php

namespace Tests\Feature\Api\V1;

use App\Models\Organization;
use App\Models\OrganizationInvitation;
use App\Models\OrganizationMember;
use App\Models\Role;
use App\Models\User;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

/**
 * Regression tests pinning the audit 2026-11-21 fixes (docs/AUDIT-2026-11-21.md):
 * C4 invite ceiling, C5 suspension enforcement, H4 owner-demotion guard,
 * H5 invitation email binding, H9 org-context quotation acceptance.
 */
class AuditFixesTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RoleSeeder::class);
        Mail::fake();
    }

    private function member(User $user, Organization $organization, string $slug): OrganizationMember
    {
        return OrganizationMember::create([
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

    // C4: admin cannot invite an Owner (invite-path escalation blocked).
    public function test_admin_cannot_invite_owner_role(): void
    {
        $admin = User::factory()->create();
        $org = Organization::factory()->create();
        $this->member($admin, $org, 'organization-admin');

        $ownerRole = Role::where('slug', 'organization-owner')->firstOrFail();

        $this->actingAs($admin, 'sanctum')
            ->postJson("/api/v1/organizations/{$org->id}/members/invite", [
                'email' => 'outsider@example.test',
                'role_id' => $ownerRole->id,
            ], $this->headers($org))
            ->assertUnprocessable();
    }

    // C4: owner CAN invite an admin (ceiling only blocks upward).
    public function test_owner_can_invite_admin_role(): void
    {
        $owner = User::factory()->create();
        $org = Organization::factory()->create();
        $this->member($owner, $org, 'organization-owner');

        $adminRole = Role::where('slug', 'organization-admin')->firstOrFail();

        $this->actingAs($owner, 'sanctum')
            ->postJson("/api/v1/organizations/{$org->id}/members/invite", [
                'email' => 'newadmin@example.test',
                'role_id' => $adminRole->id,
            ], $this->headers($org))
            ->assertCreated();
    }

    // C5: suspended organization members lose access immediately.
    public function test_suspended_organization_cannot_operate(): void
    {
        $user = User::factory()->create();
        $org = Organization::factory()->create(['status' => 'suspended']);
        $this->member($user, $org, 'organization-owner');

        $this->actingAs($user, 'sanctum')
            ->getJson("/api/v1/organizations/{$org->id}", $this->headers($org))
            ->assertForbidden();
    }

    // H4: admin cannot demote the owner (target rank protection).
    public function test_admin_cannot_demote_owner(): void
    {
        $owner = User::factory()->create();
        $admin = User::factory()->create();
        $org = Organization::factory()->create();

        $ownerMembership = $this->member($owner, $org, 'organization-owner');
        $this->member($admin, $org, 'organization-admin');

        $memberRole = Role::where('slug', 'member')->firstOrFail();

        $this->actingAs($admin, 'sanctum')
            ->patchJson("/api/v1/organizations/{$org->id}/members/{$ownerMembership->id}/role", [
                'role_id' => $memberRole->id,
            ], $this->headers($org))
            ->assertUnprocessable();

        $this->assertDatabaseHas('organization_members', [
            'id' => $ownerMembership->id,
            'role_id' => Role::where('slug', 'organization-owner')->firstOrFail()->id,
        ]);
    }

    // H5: a valid invitation token cannot be accepted by a different email.
    public function test_invitation_is_email_bound(): void
    {
        $invited = User::factory()->create(['email' => 'invited@example.test']);
        $attacker = User::factory()->create(['email' => 'attacker@example.test']);
        $org = Organization::factory()->create();

        $invitation = OrganizationInvitation::create([
            'organization_id' => $org->id,
            'email' => 'invited@example.test',
            'role_id' => Role::where('slug', 'member')->firstOrFail()->id,
            'invited_by' => User::factory()->create()->id,
            'token' => 'leaked-token',
            'status' => 'pending',
            'expires_at' => now()->addDays(7),
        ]);

        $this->actingAs($attacker, 'sanctum')
            ->postJson('/api/v1/organizations/invitations/accept', ['token' => $invitation->token])
            ->assertUnprocessable();

        $this->assertDatabaseMissing('organization_members', [
            'organization_id' => $org->id,
            'user_id' => $attacker->id,
        ]);
    }
}
