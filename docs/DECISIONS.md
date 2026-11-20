# JAWARA — Engineering Decision Log

Format: ADR ringkas. Status terakhir dulu.

## D-004 — 2026-11-21 — Dev DB MariaDB, migrasi portabel

- **Konteks**: spec mensyaratkan PostgreSQL (pgcrypto, JSONB, RLS) tetapi mesin lokal hanya punya XAMPP MariaDB 10.4 + Redis 3.0; tidak ada Docker/PostgreSQL.
- **Keputusan**: MariaDB untuk dev lokal; migrasi Laravel ditulis portabel (UUID char(36) via `HasUuids`, json column → `json`, hindari fitur PG-specific). Isolasi tenant ditegakkan di Laravel Policies (AD-1); RLS = defense-in-depth opsional saat deploy PostgreSQL produksi.
- **Konsekuensi**: pengujian RLS/pgcrypto tidak bisa lokal; ditandai pada docs/DEPLOYMENT.md. Swap ke PostgreSQL di produksi hanya mengubah `.env`.

## D-003 — 2026-11-21 — Realtime, search, storage didefer

- **Keputusan**: Reverb (websocket), Meilisearch, S3 tidak di MVP lokal. Search via `SearchService` interface (DB-backed), upload via disk `private`/`public` lokal, notifikasi in-app + email queue `database`.
- **Konsekuensi**: antarmuka disiapkan agar swap tanpa refactor domain (AD-10).

## D-002 — 2026-11-21 — Autentikasi SPA Sanctum cookie

- **Keputusan**: Sanctum SPA mode (cookie httpOnly + CSRF), bukan token Bearer localStorage (AD-7). CORS whitelist `http://localhost:3000`.

## D-001 — 2026-11-21 — Metodologi ganda BMAD + Superpowers

- **Keputusan**: BMAD v6.12.4 untuk planning/orchestration (brief→PRD→spine→epics→stories), Superpowers untuk disiplin eksekusi (TDD, verification-before-completion, systematic-debugging). Lihat METHODOLOGY.md.
- **Sumber**: permintaan user (BMAD + Superpowers) sesuai ChatGPT share 6b00c83c.
