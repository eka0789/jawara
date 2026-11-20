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

## Post-MVP (spec Phase 07–11)

- E7 Messaging realtime (Reverb) — Phase 07 — antarmuka tabel & model siap
- E8 Admin & Verification portal penuh — Phase 08 — model verifikasi & audit sudah ada
- E9 Subscription & Monetization — Phase 09 — tabel plans/subscriptions seeded
- E10 Growth: SEO programatik penuh, referral, Founding Partner — Phase 10
- E11 Production hardening: QA penuh (Playwright), security audit, deployment — Phase 11

## Prinsip urutan

Monetisasi tidak mendahului proof-of-value. Fitur premium harus memberi manfaat ekonomi terukur. Akuisisi wilayah (Salatiga→Semarang→Solo) sebelum nasional.
