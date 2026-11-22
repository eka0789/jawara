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
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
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

    // ───────────── FR-5 gap closure: images & variants write side ─────────────

    public function test_supplier_uploads_and_deletes_product_image(): void
    {
        Storage::fake('public');

        $product = Product::factory()->create(['organization_id' => $this->org->id]);

        $upload = $this->actingAs($this->user, 'sanctum')
            ->post("/api/v1/catalog/products/{$product->id}/images", [
                'image' => UploadedFile::fake()->image('produk.png', 800, 600),
            ], $this->headers());

        $upload->assertCreated();
        $this->assertTrue($upload->json('data.is_primary')); // gambar pertama
        Storage::disk('public')->assertExists($upload->json('data.path'));
        $this->assertDatabaseHas('product_images', ['product_id' => $product->id, 'is_primary' => 1]);

        // Gambar kedua bukan primary.
        $second = $this->actingAs($this->user, 'sanctum')
            ->post("/api/v1/catalog/products/{$product->id}/images", [
                'image' => UploadedFile::fake()->image('produk2.jpg'),
            ], $this->headers());
        $second->assertCreated();
        $this->assertFalse((bool) $second->json('data.is_primary'));

        // Hapus primary → gambar tersisa dipromosikan.
        $delete = $this->actingAs($this->user, 'sanctum')
            ->delete("/api/v1/catalog/products/{$product->id}/images/{$upload->json('data.id')}", [], $this->headers());
        $delete->assertOk();
        $this->assertDatabaseHas('product_images', ['id' => $second->json('data.id'), 'is_primary' => 1]);
        Storage::disk('public')->assertMissing($upload->json('data.path'));
    }

    public function test_product_image_rejects_non_image_and_caps_six(): void
    {
        Storage::fake('public');

        $product = Product::factory()->create(['organization_id' => $this->org->id]);

        // AD-11: whitelist gambar — PDF ditolak.
        $this->actingAs($this->user, 'sanctum')
            ->postJson("/api/v1/catalog/products/{$product->id}/images", [
                'image' => UploadedFile::fake()->create('dokumen.pdf', 100, 'application/pdf'),
            ], $this->headers())
            ->assertStatus(422);

        for ($i = 0; $i < 6; $i++) {
            $this->actingAs($this->user, 'sanctum')
                ->post("/api/v1/catalog/products/{$product->id}/images", [
                    'image' => UploadedFile::fake()->image("p{$i}.png"),
                ], $this->headers())
                ->assertCreated();
        }

        // Cap 6 gambar per produk.
        $this->actingAs($this->user, 'sanctum')
            ->postJson("/api/v1/catalog/products/{$product->id}/images", [
                'image' => UploadedFile::fake()->image('p7.png'),
            ], $this->headers())
            ->assertStatus(422);
    }

    public function test_supplier_manages_product_variants(): void
    {
        $product = Product::factory()->create(['organization_id' => $this->org->id]);

        $create = $this->actingAs($this->user, 'sanctum')
            ->postJson("/api/v1/catalog/products/{$product->id}/variants", [
                'name' => 'Ukuran XL',
                'sku' => 'PRD-XL',
                'price_delta' => '2500',
                'stock_quantity' => 50,
            ], $this->headers());

        $create->assertCreated()
            ->assertJsonPath('data.name', 'Ukuran XL');
        $this->assertDatabaseHas('product_variants', ['product_id' => $product->id, 'name' => 'Ukuran XL']);

        $variantId = $create->json('data.id');

        $this->actingAs($this->user, 'sanctum')
            ->delete("/api/v1/catalog/products/{$product->id}/variants/{$variantId}", [], $this->headers())
            ->assertOk();

        $this->assertDatabaseMissing('product_variants', ['id' => $variantId]);
    }

    public function test_other_org_cannot_touch_product_images_or_variants(): void
    {
        Storage::fake('public');

        $product = Product::factory()->create(['organization_id' => $this->org->id]);
        $image = $product->images()->create(['path' => 'products/x.png', 'sort_order' => 1, 'is_primary' => true]);

        $other = User::factory()->create();
        $otherOrg = Organization::factory()->create();
        OrganizationMember::create([
            'organization_id' => $otherOrg->id,
            'user_id' => $other->id,
            'role_id' => Role::where('slug', 'business-manager')->firstOrFail()->id,
            'status' => 'active',
            'joined_at' => now(),
        ]);

        $otherHeaders = ['X-Organization-Id' => $otherOrg->id];

        $this->actingAs($other, 'sanctum')
            ->delete("/api/v1/catalog/products/{$product->id}/images/{$image->id}", [], $otherHeaders)
            ->assertNotFound();

        $this->actingAs($other, 'sanctum')
            ->postJson("/api/v1/catalog/products/{$product->id}/variants", [
                'name' => 'Direbut',
            ], $otherHeaders)
            ->assertNotFound();
    }

    // ───────────────────── FR-8 gap closure: report creation ─────────────────────

    public function test_guest_can_report_published_product(): void
    {
        $product = Product::factory()->create(['organization_id' => $this->org->id]);

        $response = $this->postJson('/api/v1/reports', [
            'subject_type' => 'product',
            'subject_id' => $product->id,
            'reason' => 'fraud',
            'description' => 'Harga tidak sesuai kenyataan.',
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.status', 'open');
        $this->assertDatabaseHas('reports', [
            'subject_type' => 'product',
            'subject_id' => $product->id,
            'reason' => 'fraud',
            'status' => 'open',
        ]);
    }

    public function test_report_rejects_unpublished_subject_and_invalid_reason(): void
    {
        // Draft product tidak bisa dilaporkan (tidak tampil publik).
        $draft = Product::factory()->create(['organization_id' => $this->org->id, 'status' => 'draft']);

        $this->postJson('/api/v1/reports', [
            'subject_type' => 'product',
            'subject_id' => $draft->id,
            'reason' => 'spam',
        ])->assertStatus(422);

        $published = Product::factory()->create(['organization_id' => $this->org->id]);

        $this->postJson('/api/v1/reports', [
            'subject_type' => 'product',
            'subject_id' => $published->id,
            'reason' => 'alasan-aneh',
        ])->assertStatus(422);
    }
}
