# JAWARA — Roadmap

Strategi NOW/NEXT/GROWTH/FUTURE lihat [spec-source/JAWARA-Reference-Schema.md](spec-source/JAWARA-Reference-Schema.md) §6.

## MVP (sesi 2026-11-21, epics E1–E6) — ✅ SELESAI

- [x] E1 Foundation — monorepo, Laravel 12 + Sanctum, Next.js 16, health-check, Pint/Larastan, Docker configs, docs wajib
- [x] E2 Database — 43 tabel multi-tenant (8 domain), UUID PK, trait `BelongsToOrganization`, enums state machine, seeders (11 peran, 10 kategori, lokasi Jawa Tengah, plans), test isolasi tenant
- [x] E3 Auth & RBAC — registrasi/verifikasi/login/reset (throttled), organisasi + undangan, 11 peran, anti-escalation + audit log
- [x] E4 Business Directory — API publik (search/filter/pagination), profil perusahaan SEO + JSON-LD, profil dashboard + verifikasi dokumen privat, sitemap/robots
- [x] E5 Catalog — produk/jasa per organisasi, visibilitas harga privat, storefront publik, inquiry
- [x] E6 RFQ Engine — state machine lengkap (RFQ→Quotation→PO), snapshot finansial immutable, idempotency, concurrency-safe accept, audit log

**50 test backend hijau** (auth, RBAC, tenant isolation, directory, procurement lifecycle, catalog).

## Frontend MVP — ✅ SELESAI

Homepage + directory + profil perusahaan (server-first SEO), login/register, dashboard organisasi, manajemen profil bisnis + verifikasi (TanStack Query), desain navy/gold responsif.

## E7–E11 (2026-11-21, sesi kedua) — ✅ SELESAI

- [x] E7 Messaging — percakapan buyer↔supplier, lampiran privat, notifikasi in-app (63 test)
- [x] E8 Admin & Moderation — portal verifikasi 5-status (anti self-approval), suspensi organisasi, audit log viewer
- [x] E9 Billing — abstraksi PaymentProvider (manual bank transfer + webhook signature-verified), entitlement rfq_monthly_limit, subscription lifecycle
- [x] E10 Stats & Growth — statistik publik (counts only, tanpa fake metrics), admin analytics
- [x] E11 Production hardening — security headers, scheduler quotations:expire, backup script + restore drill, GitHub Actions CI, .env.production template, deployment checklist go-live

**Status akhir: seluruh 11 fase spec terimplementasi (63 test backend, 26 route frontend, CI + docs produksi lengkap).**

## Lanjutan opsional (post-spec)

- Realtime websocket via Laravel Reverb (antar-muka sudah polling-ready)
- Integrasi Midtrans/Xendit menggantikan ManualPaymentProvider (abstraksi siap)
- Playwright E2E + Lighthouse audit (Phase 11 lanjutan)
- Referral link program + Founding Partner badge UI

## Prinsip urutan

Monetisasi tidak mendahului proof-of-value. Fitur premium harus memberi manfaat ekonomi terukur. Akuisisi wilayah (Salatiga→Semarang→Solo) sebelum nasional.


## Fitur Penyempurnaan (2026-11-21, sesi ketiga) — ✅ SELESAI

- [x] **Tier 1 Trust & Network**: Reviews + rating (1/user/bisnis, avg publik), Follow perusahaan (+notifikasi produk baru), Connections dengan handshake auto-accept, completeness meter, widget trust di profil publik
- [x] **Tier 2 Monetisasi**: XenditProvider (Invoice API + callback token fail-closed) di balik abstraksi, Featured Listing (admin + spot di katalog publik), invoice print page, follower notifications
- [x] **Tier 3 Growth**: Referral program (kode per organisasi, landing /join/[code], atribusi register), Founding Partner otomatis (100 verified pertama), email onboarding day 1/3/7 (command + scheduler), org analytics API (views/followers/RFQ/response-rate) + card UI
- [x] **Tier 4 Enabler**: Reverb ter-install + `MessageSent` broadcast (private channel), MeilisearchSearchService (driver-selectable via SEARCH_DRIVER), PWA manifest, Playwright E2E specs (`npm run e2e`), config/jawara.php

**Total: 84 test backend hijau (294 assertions), 32 route frontend, semua gates hijau.**

## JAWARA Pintar (AI, Tier 5) — ✅ SELESAI (2026-11-22)

- [x] **Fondasi AI**: abstraksi `AiProvider` (driver GeminiProvider + NullAiProvider fail-closed, pola PaymentProvider), kuota harian per organisasi (`AiQuotaService` + ledger `ai_usage`), rate limiter `ai` (10 req/menit/user), endpoint capabilities untuk feature-flag UI
- [x] **Draft RFQ AI**: deskripsi bahasa natural → draf RFQ terstruktur via Gemini structured output (responseSchema), tervalidasi post-generation, human-in-the-loop (simpan tetap via endpoint RFQ AD-4)
- [x] **Tulis dengan AI**: copywriting deskripsi produk/jasa katalog (Bahasa Indonesia, SEO, anti-klaim palsu)
- [x] **Asisten JAWARA**: chat dashboard grounded pada katalog & direktori publik via `SearchService` (AD-10) — hanya data publik yang di-inject, references link chips dari entri DB nyata
- [x] **Analisis Penawaran AI**: perbandingan quotation pada RFQ milik buyer sendiri (summary, insights per supplier, pertimbangan netral — bukan keputusan award); data privat org sendiri di-inject setelah verifikasi kepemilikan RFQ (AD-1), model dibatasi hanya memakai angka yang diberikan
- [x] **AI Plan-Gated (monetisasi)**: kuota harian AI jadi entitlement plan (`ai_*` di plan_features, Free = default platform, Starter 2,5×, Professional 6×, Business 15×, Enterprise 25×; 0 menonaktifkan) via `EntitlementService` — frontend menampilkan CTA upgrade saat fitur dimatikan plan
- [x] **Semantic Search (embeddings)**: `AiProvider::embed` (gemini-embedding-001), tabel `ai_embeddings` (JSON vektor, cosinus PHP), command terjadwal `jawara:ai-index-embeddings` (nightly 02:30, no-op aman saat AI off), fallback semantik Asisten saat keyword FULLTEXT meleset — entitas selalu diverifikasi ulang published sehingga embedding basi tidak pernah tampil
- [x] **Frontend**: halaman `/dashboard/org/[orgId]/assistant`, panel "Draft dengan AI" di RfqManager, tombol "Tulis dengan AI" di CatalogManager, panel "Analisis dengan AI" di detail RFQ; affordance AI otomatis disembunyikan saat fitur nonaktif

## Production Hardening (audit 2026-11-22) — ✅ SELESAI

- [x] **BLOCKER**: disk `private` terkonfigurasi (verifikasi dokumen & lampiran chat sebelumnya 500 di produksi)
- [x] **BLOCKER**: config/route cache pindah ke runtime entrypoint Docker (tidak lagi bake env kosong saat build)
- [x] **BLOCKER**: `NEXT_PUBLIC_API_URL`/`NEXT_PUBLIC_APP_URL` via build.args (sebelumnya image produksi manggil localhost)
- [x] Throttle default `throttle:api` 60/menit/user untuk seluruh surface authenticated (sebelumnya write endpoints tanpa throttle)
- [x] `config/broadcasting.php` dibuat (Reverb sebelumnya diam-diam mati); service `reverb` + `scheduler` di compose; websocket location di nginx
- [x] `.env.production.example` dilengkapi (Xendit, Reverb, Meilisearch, AI embedding, DB MariaDB konsisten)
- [x] Health endpoint menambah queue state (pending/failed jobs); backup script mendukung bare-metal + Docker; DEPLOYMENT.md jadi runbook lengkap (TLS, smoke test, off-box backup, go-live checklist)
- [x] Audit log `billing.subscription_subscribe` (AD-12); API key duplikat frontend disatukan ke `lib/api.ts`

**Total: 125 test backend hijau (392 assertions, termasuk 42 test AI/semantic: kuota plan-aware, cross-tenant, rank gate, fail-closed, embeddings), 34 route frontend.**

## Kelengkapan Fitur & Infrastruktur (2026-11-22, audit-FR round) — ✅ SELESAI

- [x] **FR-5 inquiry publik**: form "Tanya Supplier" tanpa akun di detail produk (endpoint lama tak pernah dipanggil frontend)
- [x] **FR-5 gambar & varian produk**: write API (max 6 gambar, whitelist AD-11, primary auto) + panel kelola di katalog + galeri di halaman publik
- [x] **FR-7 lampiran chat**: tombol 📎 di composer (multipart) melengkapi endpoint unduh
- [x] **FR-8 laporan**: `POST /reports` (guest boleh) + tombol 🚩 di detail produk & profil + tab "Laporan" di portal admin
- [x] **Admin portal fix + featured UI**: query admin kini mengirim header organisasi (sebelumnya 400 pasti) + tab "Produk" dengan ⭐ Fiturkan 7 Hari
- [x] **Bug latent ditemukan**: `withBasicAuth(key.':')` = ArgumentCountError saat runtime — XenditProvider diperbaiki + regresi test; MidtransProvider (Snap, sha512 webhook) ditambahkan di balik abstraksi yang sama
- [x] **Infrastruktur**: mail onboarding/undangan → queued Mailable; CSP + headers di next.config; branded error pages 404/500/503; throttle per-credential login (5/menit/email); backup off-box otomatis via `BACKUP_REMOTE`; PWA icon SVG (installable Chromium); GDPR (ekspor JSON + hapus akun anonymize)
- [x] **Search & realtime**: pipeline `jawara:search-index` (Meilisearch, scheduled 02:45, no-op aman) — ROADMAP item lama; realtime chat via laravel-echo + Reverb (`Broadcast::routes` + otorisasi channel peserta)
- [x] **CI**: job Playwright E2E baru (backend serve + frontend start + chromium)
- [x] **Kontrak API disinkronkan**: 13+ endpoint shipped didokumentasikan (reviews, follow, connections, referral, analytics, attachment, GDPR, dsb.) + deviasi signed verification dijelaskan

**Total: 148 test backend hijau, lint 0 error, build produksi exit 0.** Item tersisa (butuh keputusan produk): Blog/CMS SEO, qualified-lead packaging, i18n multi-bahasa (deferred by design sejak brief).

## Roadmap lanjutan

- Blog/CMS SEO (Phase 10) — butuh keputusan strategi konten
- Qualified-lead packaging (RFQ match → lead terkualifikasi) — butuh keputusan pricing
- i18n multi-bahasa — deferred by design (brief "Out v1")
