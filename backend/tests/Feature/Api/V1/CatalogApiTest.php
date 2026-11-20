<?php

namespace Tests\Feature\Api\V1;

use App\Models\Organization;
use App\Models\OrganizationMember;
use App\Models\Product;
use App\Models\Role;
use App\Models\User;
use Database\Seeders\BusinessCategorySeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CatalogApiTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    private Organization $org;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RoleSeeder::class);
        $this->seed(BusinessCategorySeeder::class);

        $this->user = User::factory()->create();
        $this->org = Organization::factory()->create();
        OrganizationMember::create([
            'organization_id' => $this->org->id,
            'user_id' => $this->user->id,
            'role_id' => Role::where('slug', 'business-manager')->firstOrFail()->id,
            'status' => 'active',
            'joined_at' => now(),
        ]);
    }

    private function headers(): array
    {
        return ['X-Organization-Id' => $this->org->id];
    }

    public function test_supplier_creates_and_publishes_product(): void
    {
        $response = $this->actingAs($this->user, 'sanctum')->postJson('/api/v1/catalog/products', [
            'name' => 'Kardus Kustom 5 Ply',
            'description' => 'Kardus packing kuat',
            'price' => '7500',
            'unit_of_measure' => 'pcs',
            'min_order_quantity' => 100,
            'status' => 'published',
        ], $this->headers());

        $response->assertCreated()
            ->assertJsonPath('data.organization_id', $this->org->id);

        $this->assertDatabaseHas('products', ['name' => 'Kardus Kustom 5 Ply', 'organization_id' => $this->org->id, 'status' => 'published']);
    }

    public function test_public_listing_hides_private_pricing(): void
    {
        Product::factory()->create([
            'organization_id' => $this->org->id,
            'name' => 'Produk Publik',
            'price' => '10000',
            'price_visibility' => 'public',
            'status' => 'published',
        ]);
        Product::factory()->create([
            'organization_id' => $this->org->id,
            'name' => 'Produk Privat',
            'price' => '99999',
            'price_visibility' => 'members_only',
            'status' => 'published',
        ]);

        $response = $this->getJson('/api/v1/products?q=produk');

        $response->assertOk()->assertJsonCount(2, 'data');

        $public = collect($response->json('data'))->firstWhere('name', 'Produk Publik');
        $private = collect($response->json('data'))->firstWhere('name', 'Produk Privat');

        $this->assertEqualsWithDelta(10000.0, (float) $public['price'], 0.001);
        $this->assertNull($private['price']); // AD-3: hidden
        $this->assertSame('members_only', $private['price_visibility']);
    }

    public function test_draft_product_not_public(): void
    {
        Product::factory()->create(['organization_id' => $this->org->id, 'name' => 'Draft Item', 'status' => 'draft']);

        $this->getJson('/api/v1/products?q=draft')->assertOk()->assertJsonCount(0, 'data');
    }

    public function test_storefront_returns_org_products_and_services(): void
    {
        $orgSlug = $this->org->slug;

        Product::factory()->create(['organization_id' => $this->org->id, 'name' => 'Produk Storefront', 'price' => '5000', 'status' => 'published']);

        $response = $this->getJson("/api/v1/storefront/{$orgSlug}");

        $response->assertOk()->assertJsonCount(1, 'data.products');
        $this->assertSame('Produk Storefront', $response->json('data.products.0.name'));
    }

    public function test_buyer_can_submit_product_inquiry(): void
    {
        $product = Product::factory()->create(['organization_id' => $this->org->id, 'status' => 'published']);

        $response = $this->postJson('/api/v1/inquiries', [
            'product_id' => $product->id,
            'sender_name' => 'Budi Pembeli',
            'sender_email' => 'budi@pembeli.co.id',
            'message' => 'Harga untuk MOQ 5000 berapa?',
        ]);

        $response->assertCreated();
        $this->assertDatabaseHas('product_inquiries', [
            'organization_id' => $this->org->id,
            'product_id' => $product->id,
            'sender_email' => 'budi@pembeli.co.id',
        ]);
    }

    public function test_other_org_cannot_manage_listings(): void
    {
        $product = Product::factory()->create(['organization_id' => $this->org->id, 'status' => 'published']);

        $other = User::factory()->create();
        $otherOrg = Organization::factory()->create();
        OrganizationMember::create([
            'organization_id' => $otherOrg->id,
            'user_id' => $other->id,
            'role_id' => Role::where('slug', 'business-manager')->firstOrFail()->id,
            'status' => 'active',
            'joined_at' => now(),
        ]);

        // Tenant isolation (AD-1): other org cannot update this product.
        $this->actingAs($other, 'sanctum')->patchJson("/api/v1/catalog/products/{$product->id}", [
            'name' => 'Direbut',
        ], ['X-Organization-Id' => $otherOrg->id])
            ->assertNotFound();
    }
}
