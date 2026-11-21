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
