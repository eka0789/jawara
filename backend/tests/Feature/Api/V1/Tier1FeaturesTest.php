<?php

namespace Tests\Feature\Api\V1;

use App\Models\BusinessConnection;
use App\Models\BusinessFollow;
use App\Models\BusinessLocation;
use App\Models\BusinessProfile;
use App\Models\Organization;
use App\Models\OrganizationMember;
use App\Models\Role;
use App\Models\User;
use Database\Seeders\BusinessCategorySeeder;
use Database\Seeders\BusinessLocationSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Tier 1 network features regression pins: reviews, follow, connections,
 * referral attribution, analytics, founding partner.
 */
class Tier1FeaturesTest extends TestCase
{
    use RefreshDatabase;

    private User $visitor;

    private User $owner;

    private Organization $org;

    private BusinessProfile $profile;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RoleSeeder::class);
        $this->seed(BusinessCategorySeeder::class);
        $this->seed(BusinessLocationSeeder::class);

        $this->visitor = User::factory()->create();
        $this->owner = User::factory()->create();
        $this->org = Organization::factory()->create();
        OrganizationMember::create([
            'organization_id' => $this->org->id,
            'user_id' => $this->owner->id,
            'role_id' => Role::where('slug', 'organization-owner')->firstOrFail()->id,
            'status' => 'active',
            'joined_at' => now(),
        ]);
        $this->profile = BusinessProfile::factory()->create([
            'organization_id' => $this->org->id,
            'status' => 'published',
        ]);
    }

    private function headers(Organization $org): array
    {
        return ['X-Organization-Id' => $org->id];
    }

    public function test_user_can_review_a_business_once_and_update_it(): void
    {
        $this->actingAs($this->visitor, 'sanctum')
            ->postJson("/api/v1/businesses/{$this->profile->slug}/reviews", [
                'rating' => 5,
                'comment' => 'Supplier responsif dan pengiriman tepat waktu.',
            ])
            ->assertCreated();

        // Resubmit updates (unique per user per profile).
        $this->actingAs($this->visitor, 'sanctum')
            ->postJson("/api/v1/businesses/{$this->profile->slug}/reviews", [
                'rating' => 4,
                'comment' => 'Kualitas konsisten setelah repeat order.',
            ])
            ->assertCreated();

        $this->assertDatabaseCount('business_reviews', 1);
        $this->assertDatabaseHas('business_reviews', ['author_user_id' => $this->visitor->id, 'rating' => 4]);

        // Public listing shows the average.
        $this->getJson("/api/v1/businesses/{$this->profile->slug}/reviews")
            ->assertOk()
            ->assertJsonPath('meta.rating_avg', 4);
    }

    public function test_owner_cannot_review_own_business(): void
    {
        $this->actingAs($this->owner, 'sanctum')
            ->postJson("/api/v1/businesses/{$this->profile->slug}/reviews", [
                'rating' => 5,
                'comment' => 'Bisnis kami terbaik!',
            ])
            ->assertUnprocessable();
    }

    public function test_user_can_follow_and_unfollow(): void
    {
        $this->actingAs($this->visitor, 'sanctum')
            ->postJson("/api/v1/businesses/{$this->profile->slug}/follow")
            ->assertCreated();

        $this->assertDatabaseHas('business_follows', ['user_id' => $this->visitor->id, 'organization_id' => $this->org->id]);

        $this->actingAs($this->visitor, 'sanctum')
            ->deleteJson("/api/v1/businesses/{$this->profile->slug}/follow")
            ->assertOk();

        $this->assertDatabaseMissing('business_follows', ['user_id' => $this->visitor->id]);
    }

    public function test_connection_request_handshake_accepts_reverse(): void
    {
        $other = User::factory()->create();
        $otherOrg = Organization::factory()->create();
        OrganizationMember::create([
            'organization_id' => $otherOrg->id,
            'user_id' => $other->id,
            'role_id' => Role::where('slug', 'organization-owner')->firstOrFail()->id,
            'status' => 'active',
            'joined_at' => now(),
        ]);

        // Owner org requests connection to otherOrg by id (no profile needed).
        $request = $this->actingAs($this->owner, 'sanctum')
            ->postJson('/api/v1/connections', [
                'target_organization_id' => $otherOrg->id,
            ], $this->headers($this->org));
        $request->assertCreated()->assertJsonPath('data.status', 'pending');

        // otherOrg requests the REVERSE — auto-accepts the handshake.
        $this->actingAs($other, 'sanctum')
            ->postJson("/api/v1/businesses/{$this->profile->slug}/connections", [], $this->headers($otherOrg))
            ->assertOk()
            ->assertJsonPath('data.status', 'accepted');

        $this->assertDatabaseHas('business_connections', [
            'requester_organization_id' => $this->org->id,
            'target_organization_id' => $otherOrg->id,
            'status' => 'accepted',
        ]);
    }

    public function test_only_target_organization_can_respond_to_connection(): void
    {
        $other = User::factory()->create();
        $otherOrg = Organization::factory()->create();
        OrganizationMember::create([
            'organization_id' => $otherOrg->id,
            'user_id' => $other->id,
            'role_id' => Role::where('slug', 'organization-owner')->firstOrFail()->id,
            'status' => 'active',
            'joined_at' => now(),
        ]);

        $connection = BusinessConnection::create([
            'requester_organization_id' => $this->org->id,
            'target_organization_id' => $otherOrg->id,
            'status' => 'pending',
        ]);

        // The REQUESTER cannot respond to its own request.
        $this->actingAs($this->owner, 'sanctum')
            ->postJson("/api/v1/connections/{$connection->id}/respond", ['action' => 'accept'], $this->headers($this->org))
            ->assertNotFound();

        // The TARGET accepts.
        $this->actingAs($other, 'sanctum')
            ->postJson("/api/v1/connections/{$connection->id}/respond", ['action' => 'accept'], $this->headers($otherOrg))
            ->assertOk();
    }

    public function test_referral_code_attribution_on_registration(): void
    {
        $this->org->update(['referral_code' => 'REFTEST12']);

        $response = $this->postJson('/api/v1/auth/register', [
            'name' => 'Referral User',
            'email' => 'ref@example.test',
            'password' => 'Rahasia123!',
            'referral_code' => 'REFTEST12',
        ]);

        $response->assertCreated();
        $this->assertDatabaseHas('users', [
            'email' => 'ref@example.test',
            'referred_by_org_id' => $this->org->id,
        ]);
    }

    public function test_referral_landing_resolves_code(): void
    {
        $this->org->update(['referral_code' => 'REFTEST12']);

        $this->getJson('/api/v1/referrals/REFTEST12')
            ->assertOk()
            ->assertJsonPath('data.organization_name', $this->org->name);
    }

    public function test_profile_show_exposes_trust_widgets(): void
    {
        $this->profile->update([
            'location_id' => BusinessLocation::firstOrFail()->id,
            'logo_path' => 'logos/test.png',
            'public_email' => 'kontak@example.test',
            'public_phone' => '081200000000',
            'website_url' => 'https://contoh.co.id',
            'full_address' => 'Jl. Contoh No. 1, Salatiga',
        ]);

        BusinessFollow::create(['user_id' => $this->visitor->id, 'organization_id' => $this->org->id, 'followed_at' => now()]);

        $this->actingAs($this->visitor, 'sanctum')
            ->getJson("/api/v1/directory/{$this->profile->slug}")
            ->assertOk()
            ->assertJsonPath('data.followers_count', 1)
            ->assertJsonPath('data.is_following', true)
            ->assertJsonPath('data.completeness', 100); // factory fills all weighted fields
    }
}
