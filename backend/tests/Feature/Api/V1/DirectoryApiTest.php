<?php

namespace Tests\Feature\Api\V1;

use App\Models\BusinessCategory;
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
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class DirectoryApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RoleSeeder::class);
        $this->seed(BusinessCategorySeeder::class);
        $this->seed(BusinessLocationSeeder::class);
    }

    private function makeOwner(User $user, Organization $organization, string $roleSlug = 'organization-owner'): void
    {
        OrganizationMember::create([
            'organization_id' => $organization->id,
            'user_id' => $user->id,
            'role_id' => Role::where('slug', $roleSlug)->firstOrFail()->id,
            'status' => 'active',
            'joined_at' => now(),
        ]);
    }

    public function test_directory_lists_only_published_profiles(): void
    {
        BusinessProfile::factory()->create(['display_name' => 'CV Maju Bersama', 'status' => 'published']);
        BusinessProfile::factory()->create(['display_name' => 'CV Tersembunyi', 'status' => 'draft']);

        $response = $this->getJson('/api/v1/directory');

        $response->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.display_name', 'CV Maju Bersama');
    }

    public function test_directory_filters_by_category_location_and_verified(): void
    {
        $fnc = BusinessCategory::where('slug', 'food-and-beverage')->firstOrFail();
        $tech = BusinessCategory::where('slug', 'technology')->firstOrFail();
        $salatiga = BusinessLocation::where('slug', 'salatiga')->firstOrFail();

        BusinessProfile::factory()->create(['display_name' => 'Kopi A', 'category_id' => $fnc->id, 'location_id' => $salatiga->id, 'verification_status' => 'verified', 'status' => 'published']);
        BusinessProfile::factory()->create(['display_name' => 'Kopi B', 'category_id' => $fnc->id, 'status' => 'published']);
        BusinessProfile::factory()->create(['display_name' => 'Tekno C', 'category_id' => $tech->id, 'status' => 'published']);

        $this->getJson('/api/v1/directory?category=food-and-beverage')
            ->assertOk()->assertJsonPath('meta.total', 2);

        $this->getJson('/api/v1/directory?location=salatiga')
            ->assertOk()->assertJsonPath('meta.total', 1);

        $this->getJson('/api/v1/directory?verified=1')
            ->assertOk()->assertJsonPath('meta.total', 1);
    }

    public function test_directory_search_matches_name_and_description(): void
    {
        BusinessProfile::factory()->create(['display_name' => 'Packaging Prima', 'status' => 'published']);
        BusinessProfile::factory()->create(['display_name' => 'Lain Hal', 'description' => 'jasa packaging kardus', 'status' => 'published']);

        $this->getJson('/api/v1/directory?q=packaging')
            ->assertOk()->assertJsonPath('meta.total', 2);
    }

    public function test_company_profile_page_returns_public_data_only(): void
    {
        $profile = BusinessProfile::factory()->create([
            'display_name' => 'PT Aman Data',
            'description' => 'deskripsi lengkap',
            'status' => 'published',
        ]);

        $response = $this->getJson("/api/v1/directory/{$profile->slug}");

        $response->assertOk()
            ->assertJsonPath('data.display_name', 'PT Aman Data')
            ->assertJsonPath('data.verification_status', 'unverified')
            ->assertJsonMissing(['organization_id']);
    }

    public function test_autocomplete_returns_published_matches(): void
    {
        BusinessProfile::factory()->create(['display_name' => 'Sumber Rejeki', 'status' => 'published']);
        BusinessProfile::factory()->create(['display_name' => 'Sumber Barokah', 'status' => 'draft']);

        $this->getJson('/api/v1/directory/autocomplete?q=sumber')
            ->assertOk()->assertJsonCount(1, 'data');
    }

    public function test_org_can_create_and_update_business_profile(): void
    {
        $user = User::factory()->create();
        $organization = Organization::factory()->create();
        $this->makeOwner($user, $organization);

        $create = $this->actingAs($user, 'sanctum')->putJson('/api/v1/businesses/profile', [
            'display_name' => 'Profil Baru Saya',
            'description' => 'Deskripsi perusahaan',
            'status' => 'published',
        ], ['X-Organization-Id' => $organization->id]);

        $create->assertOk()->assertJsonPath('data.display_name', 'Profil Baru Saya');

        $profileId = $create->json('data.id');

        $update = $this->actingAs($user, 'sanctum')->putJson('/api/v1/businesses/profile', [
            'display_name' => 'Profil Baru Saya (Edit)',
            'status' => 'published',
        ], ['X-Organization-Id' => $organization->id]);

        $update->assertOk();
        $this->assertSame($profileId, $update->json('data.id')); // slug stays stable
    }

    public function test_member_role_cannot_update_business_profile(): void
    {
        $user = User::factory()->create();
        $organization = Organization::factory()->create();
        $this->makeOwner($user, $organization, 'member');

        // Audit 2026-11-24: penolakan peran = 403 (otorisasi), bukan 422
        // (validasi) — amplop 422 menyamarkan bahwa ini gate izin.
        $this->actingAs($user, 'sanctum')->putJson('/api/v1/businesses/profile', [
            'display_name' => 'Tidak Boleh',
        ], ['X-Organization-Id' => $organization->id])
            ->assertForbidden();
    }

    public function test_verification_document_is_stored_on_private_disk(): void
    {
        Storage::fake('private');
        Storage::fake('public');

        $user = User::factory()->create();
        $organization = Organization::factory()->create();
        $this->makeOwner($user, $organization);

        BusinessProfile::factory()->create(['organization_id' => $organization->id, 'status' => 'published']);

        $response = $this->actingAs($user, 'sanctum')->postJson('/api/v1/businesses/profile/verification', [
            'document_type' => 'nib',
            'document' => UploadedFile::fake()->create('nib.pdf', 500, 'application/pdf'),
        ], ['X-Organization-Id' => $organization->id]);

        $response->assertCreated();

        $path = $response->json('data.document_path');
        Storage::disk('private')->assertExists($path);
        Storage::disk('public')->assertMissing($path);

        $this->assertDatabaseHas('business_profiles', [
            'organization_id' => $organization->id,
            'verification_status' => 'pending',
        ]);
    }

    public function test_resubmission_blocked_while_pending(): void
    {
        Storage::fake('private');

        $user = User::factory()->create();
        $organization = Organization::factory()->create();
        $this->makeOwner($user, $organization);

        BusinessProfile::factory()->create(['organization_id' => $organization->id, 'verification_status' => 'pending', 'status' => 'published']);

        $this->actingAs($user, 'sanctum')->postJson('/api/v1/businesses/profile/verification', [
            'document_type' => 'nib',
            'document' => UploadedFile::fake()->create('nib.pdf', 500, 'application/pdf'),
        ], ['X-Organization-Id' => $organization->id])
            ->assertUnprocessable();
    }
}
