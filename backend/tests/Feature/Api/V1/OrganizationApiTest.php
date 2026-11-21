<?php

namespace Tests\Feature\Api\V1;

use App\Models\Organization;
use App\Models\OrganizationInvitation;
use App\Models\OrganizationMember;
use App\Models\Role;
use App\Models\User;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class OrganizationApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RoleSeeder::class);
    }

    private function makeMember(User $user, Organization $organization, string $roleSlug): OrganizationMember
    {
        return OrganizationMember::create([
            'organization_id' => $organization->id,
            'user_id' => $user->id,
            'role_id' => Role::where('slug', $roleSlug)->firstOrFail()->id,
            'status' => 'active',
            'joined_at' => now(),
        ]);
    }

    public function test_user_can_create_organization_and_becomes_owner(): void
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user, 'sanctum')->postJson('/api/v1/organizations', [
            'name' => 'PT Karya Jaya',
            'organization_type' => 'company',
        ]);

        $response->assertCreated()->assertJsonPath('data.name', 'PT Karya Jaya');

        $this->assertDatabaseHas('organization_members', [
            'organization_id' => $response->json('data.id'),
            'user_id' => $user->id,
            'role_id' => Role::where('slug', 'organization-owner')->firstOrFail()->id,
        ]);
    }

    public function test_member_can_read_own_organization_with_header(): void
    {
        $user = User::factory()->create();
        $organization = Organization::factory()->create();
        $this->makeMember($user, $organization, 'member');

        $this->actingAs($user, 'sanctum')
            ->getJson("/api/v1/organizations/{$organization->id}", ['X-Organization-Id' => $organization->id])
            ->assertOk()
            ->assertJsonPath('data.id', $organization->id);
    }

    public function test_non_member_cannot_read_organization(): void
    {
        $user = User::factory()->create();
        $organization = Organization::factory()->create();

        $this->actingAs($user, 'sanctum')
            ->getJson("/api/v1/organizations/{$organization->id}", ['X-Organization-Id' => $organization->id])
            ->assertForbidden();
    }

    public function test_request_without_organization_header_is_rejected(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user, 'sanctum')
            ->getJson('/api/v1/organizations/00000000-0000-0000-0000-000000000000')
            ->assertStatus(400);
    }

    public function test_owner_can_invite_member_and_invitation_can_be_accepted(): void
    {
        Notification::fake();

        $owner = User::factory()->create();
        $invitee = User::factory()->create();
        $organization = Organization::factory()->create();
        $this->makeMember($owner, $organization, 'organization-owner');
        $memberRole = Role::where('slug', 'member')->firstOrFail();

        $invite = $this->actingAs($owner, 'sanctum')->postJson("/api/v1/organizations/{$organization->id}/members/invite", [
            'email' => $invitee->email,
            'role_id' => $memberRole->id,
        ], ['X-Organization-Id' => $organization->id]);

        $invite->assertCreated();
        $this->assertNull($invite->json('data.token')); // H5: token never leaks via API
        $token = OrganizationInvitation::where('email', $invitee->email)->latest()->firstOrFail()->token;

        $this->actingAs($invitee, 'sanctum')
            ->postJson('/api/v1/organizations/invitations/accept', ['token' => $token])
            ->assertOk();

        $this->assertDatabaseHas('organization_members', [
            'organization_id' => $organization->id,
            'user_id' => $invitee->id,
            'status' => 'active',
        ]);
    }

    public function test_expired_invitation_is_rejected(): void
    {
        $invitee = User::factory()->create();
        $organization = Organization::factory()->create();

        OrganizationInvitation::create([
            'organization_id' => $organization->id,
            'email' => $invitee->email,
            'role_id' => Role::where('slug', 'member')->firstOrFail()->id,
            'invited_by' => User::factory()->create()->id,
            'token' => 'expired-token',
            'status' => 'pending',
            'expires_at' => now()->subDay(),
        ]);

        $this->actingAs($invitee, 'sanctum')
            ->postJson('/api/v1/organizations/invitations/accept', ['token' => 'expired-token'])
            ->assertUnprocessable();
    }

    public function test_member_cannot_promote_member_above_own_rank(): void
    {
        $admin = User::factory()->create();
        $member = User::factory()->create();
        $organization = Organization::factory()->create();

        $adminMembership = $this->makeMember($admin, $organization, 'organization-admin');
        $memberMembership = $this->makeMember($member, $organization, 'member');

        $ownerRole = Role::where('slug', 'organization-owner')->firstOrFail();

        $this->actingAs($admin, 'sanctum')
            ->patchJson("/api/v1/organizations/{$organization->id}/members/{$memberMembership->id}/role", [
                'role_id' => $ownerRole->id,
            ], ['X-Organization-Id' => $organization->id])
            ->assertUnprocessable();

        $this->assertDatabaseMissing('audit_logs', ['action' => 'member.role_changed']);
    }

    public function test_owner_can_promote_member_to_admin(): void
    {
        $owner = User::factory()->create();
        $member = User::factory()->create();
        $organization = Organization::factory()->create();

        $this->makeMember($owner, $organization, 'organization-owner');
        $memberMembership = $this->makeMember($member, $organization, 'member');

        $adminRole = Role::where('slug', 'organization-admin')->firstOrFail();

        $this->actingAs($owner, 'sanctum')
            ->patchJson("/api/v1/organizations/{$organization->id}/members/{$memberMembership->id}/role", [
                'role_id' => $adminRole->id,
            ], ['X-Organization-Id' => $organization->id])
            ->assertOk();

        $this->assertDatabaseHas('organization_members', [
            'id' => $memberMembership->id,
            'role_id' => $adminRole->id,
        ]);
        $this->assertDatabaseHas('audit_logs', ['action' => 'member.role_changed']);
    }

    public function test_platform_role_cannot_be_granted_via_organization(): void
    {
        $owner = User::factory()->create();
        $member = User::factory()->create();
        $organization = Organization::factory()->create();

        $this->makeMember($owner, $organization, 'organization-owner');
        $memberMembership = $this->makeMember($member, $organization, 'member');

        $superAdminRole = Role::where('slug', 'super-admin')->firstOrFail();

        $this->actingAs($owner, 'sanctum')
            ->patchJson("/api/v1/organizations/{$organization->id}/members/{$memberMembership->id}/role", [
                'role_id' => $superAdminRole->id,
            ], ['X-Organization-Id' => $organization->id])
            ->assertUnprocessable();
    }

    public function test_last_owner_cannot_be_removed(): void
    {
        $owner = User::factory()->create();
        $organization = Organization::factory()->create();
        $ownerMembership = $this->makeMember($owner, $organization, 'organization-owner');

        $this->actingAs($owner, 'sanctum')
            ->deleteJson("/api/v1/organizations/{$organization->id}/members/{$ownerMembership->id}", [], ['X-Organization-Id' => $organization->id])
            ->assertUnprocessable();

        $this->assertDatabaseHas('organization_members', ['id' => $ownerMembership->id, 'status' => 'active']);
    }

    public function test_removed_member_loses_access_immediately(): void
    {
        $owner = User::factory()->create();
        $member = User::factory()->create();
        $organization = Organization::factory()->create();

        $this->makeMember($owner, $organization, 'organization-owner');
        $memberMembership = $this->makeMember($member, $organization, 'member');

        $this->actingAs($owner, 'sanctum')
            ->deleteJson("/api/v1/organizations/{$organization->id}/members/{$memberMembership->id}", [], ['X-Organization-Id' => $organization->id])
            ->assertOk();

        $this->actingAs($member, 'sanctum')
            ->getJson("/api/v1/organizations/{$organization->id}", ['X-Organization-Id' => $organization->id])
            ->assertForbidden();
    }
}
