<?php

namespace Tests\Feature\Api\V1;

use App\Models\BusinessProfile;
use App\Models\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

/**
 * ROADMAP: Meilisearch indexing pipeline. Command pushes published entities;
 * skipped loudly when Meilisearch is not configured (default FULLTEXT driver).
 */
class SearchIndexTest extends TestCase
{
    use RefreshDatabase;

    protected function tearDown(): void
    {
        config(['services.meilisearch.host' => env('MEILISEARCH_HOST')]);
        parent::tearDown();
    }

    public function test_search_index_pushes_published_entities(): void
    {
        config(['services.meilisearch.host' => 'http://meili.test', 'services.meilisearch.key' => 'key-1']);

        Http::fake([
            'meili.test/*' => Http::response(['taskUid' => 1], 202),
        ]);

        Product::factory()->count(2)->create();
        Product::factory()->create(['status' => 'draft']);
        BusinessProfile::factory()->count(2)->create();

        $exit = Artisan::call('jawara:search-index');

        $this->assertSame(0, $exit);

        Http::assertSent(function ($request) {
            if (str_contains($request->url(), '/indexes/products/documents')) {
                return count($request->data()) === 2
                    && isset($request->data()[0]['id'], $request->data()[0]['name']);
            }

            if (str_contains($request->url(), '/indexes/business-profiles/documents')) {
                return count($request->data()) === 2;
            }

            return false;
        });
    }

    public function test_search_index_skips_when_meilisearch_unconfigured(): void
    {
        config(['services.meilisearch.host' => '']);

        Product::factory()->count(2)->create();

        Http::fake();

        $exit = Artisan::call('jawara:search-index');

        $this->assertSame(0, $exit);
        Http::assertNothingSent();
    }

    public function test_search_index_fails_loudly_on_meilisearch_error(): void
    {
        config(['services.meilisearch.host' => 'http://meili.test']);

        Http::fake([
            'meili.test/*' => Http::response(['message' => 'boom'], 500),
        ]);

        Product::factory()->create();

        $exit = Artisan::call('jawara:search-index');

        $this->assertSame(1, $exit);
    }
}
