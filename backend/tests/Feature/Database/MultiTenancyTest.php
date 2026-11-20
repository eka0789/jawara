<?php

namespace Tests\Feature\Database;

use App\Models\Organization;
use App\Models\OrganizationMember;
use App\Models\Product;
use App\Models\Quotation;
use App\Models\Rfq;
use App\Models\Role;
use App\Models\User;
use Database\Seeders\RoleSeeder;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Tests\TestCase;

/**
 * Engineering Gate (AD-1): cross-tenant isolation must be verified before
 * any milestone advances. These tests pin the database-level guarantees.
 */
class MultiTenancyTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RoleSeeder::class);
    }

    public function test_duplicate_organization_membership_is_rejected(): void
    {
        $user = User::factory()->create();
        $organization = Organization::factory()->create();
        $role = Role::where('slug', 'member')->firstOrFail();

        OrganizationMember::create([
            'organization_id' => $organization->id,
            'user_id' => $user->id,
            'role_id' => $role->id,
            'status' => 'active',
            'joined_at' => now(),
        ]);

        $this->expectException(QueryException::class);

        OrganizationMember::create([
            'organization_id' => $organization->id,
            'user_id' => $user->id,
            'role_id' => $role->id,
            'status' => 'active',
            'joined_at' => now(),
        ]);
    }

    public function test_one_quotation_per_supplier_per_rfq_is_rejected(): void
    {
        $quotation = Quotation::factory()->create();

        $this->expectException(QueryException::class);

        Quotation::create([
            'rfq_id' => $quotation->rfq_id,
            'supplier_organization_id' => $quotation->supplier_organization_id,
            'created_by' => $quotation->created_by,
            'status' => 'draft',
            'currency' => 'IDR',
        ]);
    }

    public function test_organization_scoped_queries_only_return_own_records(): void
    {
        $orgA = Organization::factory()->create();
        $orgB = Organization::factory()->create();

        $productA = Product::factory()->create(['organization_id' => $orgA->id]);
        Product::factory()->create(['organization_id' => $orgB->id]);

        $rfqA = Rfq::factory()->create(['buyer_organization_id' => $orgA->id]);
        Rfq::factory()->create(['buyer_organization_id' => $orgB->id]);

        $this->assertSame([$productA->id], Product::forOrganization($orgA->id)->pluck('id')->all());
        $this->assertSame([$rfqA->id], Rfq::forOrganization($orgA->id)->pluck('id')->all());
        $this->assertSame(1, Product::forOrganization($orgA->id)->count());
        $this->assertSame(1, Rfq::forOrganization($orgA->id)->count());
    }

    public function test_invalid_foreign_keys_are_rejected(): void
    {
        $this->expectException(QueryException::class);

        DB::table('rfqs')->insert([
            'id' => (string) Str::uuid(),
            'buyer_organization_id' => (string) Str::uuid(), // nonexistent organization
            'created_by' => (string) Str::uuid(),             // nonexistent user
            'title' => 'Invalid FK test',
            'status' => 'draft',
            'currency' => 'IDR',
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    public function test_uuid_primary_keys_are_generated_for_business_entities(): void
    {
        $organization = Organization::factory()->create();

        $this->assertMatchesRegularExpression(
            '/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i',
            $organization->id,
        );
    }
}
