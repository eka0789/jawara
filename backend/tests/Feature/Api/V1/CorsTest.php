<?php

namespace Tests\Feature\Api\V1;

use Tests\TestCase;

/**
 * Regresi CORS multi-origin (audit 2026-11-24): browser memperlakukan
 * http://localhost:3000 dan http://127.0.0.1:3000 sebagai origin BERBEDA.
 * FRONTEND_URL tunggal pernah membuat seluruh mutasi SPA diblokir CORS saat
 * dev/e2e dibuka via hostname yang tidak terdaftar (gejala: "Tidak dapat
 * terhubung ke server"). config/cors.php kini membaca CORS_ALLOWED_ORIGINS
 * (comma-separated) dengan fallback FRONTEND_URL.
 */
class CorsTest extends TestCase
{
    public function test_preflight_allows_each_configured_origin(): void
    {
        config([
            'cors.allowed_origins' => ['http://localhost:3000', 'http://127.0.0.1:3000'],
        ]);

        foreach (['http://localhost:3000', 'http://127.0.0.1:3000'] as $origin) {
            $response = $this->call('OPTIONS', '/api/v1/auth/login', [], [], [], [
                'HTTP_ORIGIN' => $origin,
                'HTTP_ACCESS_CONTROL_REQUEST_METHOD' => 'POST',
            ]);

            $response->assertSuccessful();
            $this->assertSame(
                $origin,
                $response->headers->get('Access-Control-Allow-Origin'),
                "Origin {$origin} seharusnya diizinkan."
            );
            $this->assertSame('true', $response->headers->get('Access-Control-Allow-Credentials'));
        }
    }

    public function test_preflight_from_unlisted_origin_gets_no_acao_header(): void
    {
        // Catatan: dengan TEPAT satu allowed origin, fruitcake/php-cors selalu
        // meng-set ACAO ke origin tsb (optimasi cacheable) — browser tetap
        // memblokir karena nilai tidak cocok dengan origin peminta. Perilaku
        // "tanpa ACAO" untuk origin asing teramati pada konfigurasi multi-origin.
        config([
            'cors.allowed_origins' => ['http://localhost:3000', 'http://127.0.0.1:3000'],
        ]);

        $response = $this->call('OPTIONS', '/api/v1/auth/login', [], [], [], [
            'HTTP_ORIGIN' => 'http://evil.example',
            'HTTP_ACCESS_CONTROL_REQUEST_METHOD' => 'POST',
        ]);

        $this->assertNull(
            $response->headers->get('Access-Control-Allow-Origin'),
            'Origin tak terdaftar tidak boleh menerima Access-Control-Allow-Origin.'
        );
    }

    public function test_actual_request_echoes_allowed_origin(): void
    {
        config([
            'cors.allowed_origins' => ['http://localhost:3000', 'http://127.0.0.1:3000'],
        ]);

        $response = $this->getJson('/api/v1/health', [
            'Origin' => 'http://127.0.0.1:3000',
        ]);

        $response->assertOk();
        $this->assertSame(
            'http://127.0.0.1:3000',
            $response->headers->get('Access-Control-Allow-Origin')
        );
    }
}
