<?php

namespace Tests\Unit\Domain\AI;

use App\Domain\AI\Exceptions\AiUnavailableException;
use App\Domain\AI\Providers\GeminiProvider;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

/**
 * Tier 5: Gemini driver contract — request shaping, parsing, fail-closed
 * behaviour. All HTTP is faked; no real API calls in CI.
 */
class GeminiProviderTest extends TestCase
{
    private GeminiProvider $provider;

    protected function setUp(): void
    {
        parent::setUp();

        config([
            'jawara.ai.key' => 'test-key',
            'jawara.ai.model' => 'gemini-test',
        ]);

        $this->provider = new GeminiProvider;
    }

    public function test_generates_text_and_reports_usage(): void
    {
        Http::fake([
            'generativelanguage.googleapis.com/*' => Http::response([
                'candidates' => [
                    ['content' => ['parts' => [['text' => 'Halo, dunia!']], 'role' => 'model', 'finishReason' => 'STOP']],
                ],
                'usageMetadata' => ['promptTokenCount' => 120, 'candidatesTokenCount' => 45],
            ]),
        ]);

        $result = $this->provider->generate(
            'Kamu asisten.',
            [['role' => 'user', 'content' => 'Halo']],
            null,
        );

        $this->assertSame('Halo, dunia!', $result->text);
        $this->assertSame(120, $result->inputTokens);
        $this->assertSame(45, $result->outputTokens);
        $this->assertSame('gemini-test', $result->model);
    }

    public function test_request_contains_system_instruction_and_schema(): void
    {
        Http::fake([
            'generativelanguage.googleapis.com/*' => Http::response([
                'candidates' => [
                    ['content' => ['parts' => [['text' => '{"ok":true}']], 'role' => 'model', 'finishReason' => 'STOP']],
                ],
            ]),
        ]);

        $this->provider->generate(
            'Kamu perancang RFQ.',
            [
                ['role' => 'user', 'content' => 'turn 1'],
                ['role' => 'assistant', 'content' => 'turn 2'],
                ['role' => 'user', 'content' => 'turn 3'],
            ],
            ['type' => 'OBJECT', 'properties' => ['ok' => ['type' => 'STRING']]],
            ['temperature' => 0.2, 'maxOutputTokens' => 512],
        );

        Http::assertSent(function ($request) {
            $payload = $request->data();

            return $request->hasHeader('x-goog-api-key', 'test-key')
                && str_contains($request->url(), 'models/gemini-test:generateContent')
                && $payload['systemInstruction']['parts'][0]['text'] === 'Kamu perancang RFQ.'
                && $payload['contents'][1]['role'] === 'model'
                && $payload['contents'][2]['role'] === 'user'
                && $payload['generationConfig']['temperature'] === 0.2
                && $payload['generationConfig']['maxOutputTokens'] === 512
                && $payload['generationConfig']['responseMimeType'] === 'application/json'
                && $payload['generationConfig']['responseSchema']['type'] === 'OBJECT';
        });
    }

    public function test_throws_when_api_key_missing(): void
    {
        config(['jawara.ai.key' => '']);

        $this->expectException(AiUnavailableException::class);
        $this->expectExceptionMessage('Fitur AI belum aktif');

        $this->provider->generate('system', [['role' => 'user', 'content' => 'halo']]);
    }

    public function test_throws_on_http_error(): void
    {
        Http::fake([
            'generativelanguage.googleapis.com/*' => Http::response(['error' => ['message' => 'boom']], 500),
        ]);

        $this->expectException(AiUnavailableException::class);
        $this->expectExceptionMessage('sedang tidak tersedia');

        $this->provider->generate('system', [['role' => 'user', 'content' => 'halo']]);
    }

    public function test_throws_when_content_is_blocked(): void
    {
        Http::fake([
            'generativelanguage.googleapis.com/*' => Http::response([
                'promptFeedback' => ['blockReason' => 'SAFETY'],
            ]),
        ]);

        $this->expectException(AiUnavailableException::class);
        $this->expectExceptionMessage('kebijakan konten AI');

        $this->provider->generate('system', [['role' => 'user', 'content' => 'halo']]);
    }

    public function test_throws_on_empty_candidate(): void
    {
        Http::fake([
            'generativelanguage.googleapis.com/*' => Http::response([
                'candidates' => [
                    ['content' => ['parts' => [['text' => '']], 'role' => 'model', 'finishReason' => 'STOP']],
                ],
            ]),
        ]);

        $this->expectException(AiUnavailableException::class);
        $this->expectExceptionMessage('tidak menghasilkan jawaban');

        $this->provider->generate('system', [['role' => 'user', 'content' => 'halo']]);
    }

    public function test_embed_returns_vector_and_sends_task_type(): void
    {
        config(['jawara.ai.embedding_model' => 'gemini-test']);

        Http::fake([
            'generativelanguage.googleapis.com/*' => Http::response([
                'embedding' => ['values' => [0.1, -0.2, 0.3]],
            ]),
        ]);

        $vector = $this->provider->embed('kopi robusta lampung', 'RETRIEVAL_QUERY');

        $this->assertSame([0.1, -0.2, 0.3], $vector);

        Http::assertSent(function ($request) {
            $payload = $request->data();

            return str_contains($request->url(), 'models/gemini-test:embedContent')
                && $payload['taskType'] === 'RETRIEVAL_QUERY'
                && $payload['content']['parts'][0]['text'] === 'kopi robusta lampung';
        });
    }

    public function test_embed_throws_when_unconfigured(): void
    {
        config(['jawara.ai.key' => '']);

        $this->expectException(AiUnavailableException::class);

        $this->provider->embed('teks');
    }

    public function test_embed_throws_on_http_error(): void
    {
        Http::fake([
            'generativelanguage.googleapis.com/*' => Http::response(['error' => ['message' => 'boom']], 503),
        ]);

        $this->expectException(AiUnavailableException::class);

        $this->provider->embed('teks');
    }

    public function test_embed_throws_on_missing_values(): void
    {
        Http::fake([
            'generativelanguage.googleapis.com/*' => Http::response([]),
        ]);

        $this->expectException(AiUnavailableException::class);

        $this->provider->embed('teks');
    }
}
