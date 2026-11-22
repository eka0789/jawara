# JAWARA — API Contract v1

Semua endpoint di bawah prefix `/api/v1`. Auth: Sanctum SPA cookie (CSRF via `/sanctum/csrf-cookie`). Context organisasi privat: header `X-Organization-Id` (divalidasi keanggotaan server-side oleh middleware `org.member`).

## Envelope

```jsonc
// sukses tunggal
{ "data": { ... } }
// koleksi terpaginasi
{ "data": [ ... ], "meta": { "current_page", "last_page", "total" } }
// error validasi
{ "message": "human readable", "errors": { "field": ["msg"] } }   // 422
```

## Endpoint (status MVP)

| Method | Path | Auth | Keterangan |
|---|---|---|---|
| GET | /health | — | Health check (app, database, cache + queue counters) |
| POST | /auth/register | — | Daftar + kirim email verifikasi (throttle 10/menit + 5/menit per email) |
| POST | /auth/login | — | Login (throttle) |
| POST | /auth/logout | ✓ | Hapus token sesi |
| GET | /auth/me | ✓ | Profil + daftar organisasi aktif + peran |
| GET | /email/verify/{id}/{hash} | — (signed web) | Verifikasi via tautan bertanda tangan → redirect SPA (bukan POST API) |
| GET | /auth/me/export | ✓ | GDPR: ekspor JSON data pribadi |
| DELETE | /auth/me | ✓ | GDPR: hapus akun — PII dianonimkan, `{ password }` wajib (irreversibel) |
| POST | /auth/email/resend | ✓ | Kirim ulang verifikasi |
| POST | /auth/password/forgot · /reset | — | Reset password |
| GET/POST | /organizations | ✓ | Daftar organisasi saya / buat (creator = Owner) |
| GET/PATCH | /organizations/{id} | ✓+org | Detail / update (rank ≥ admin) |
| GET | /organizations/{id}/members | ✓+org | Anggota aktif |
| POST | /organizations/{id}/members/invite | ✓+org | Undang anggota (rank ≥ admin) |
| PATCH | /organizations/{id}/members/{memberId}/role | ✓+org | Ganti peran (anti-escalation, audit) |
| DELETE | /organizations/{id}/members/{memberId} | ✓+org | Keluarkan (owner terakhir terlindungi) |
| POST | /organizations/invitations/accept | ✓ | Terima undangan { token } |
| GET/PUT | /businesses/profile | ✓+org | Profil bisnis organisasi |
| POST | /businesses/profile/logo | ✓+org | Upload logo (whitelist gambar) |
| POST | /businesses/profile/verification | ✓+org | Kirim dokumen verifikasi (disk privat) |
| GET | /directory | — | Direktori publik: `q, category, location, verified, page` |
| GET | /directory/autocomplete | — | Autocomplete nama |
| GET | /directory/categories · /locations | — | Opsi filter |
| GET | /directory/{slug} | — | Profil publik perusahaan |
| GET/POST | /rfqs | ✓+org | RFQ milik organisasi (buyer) |
| PATCH | /rfqs/{id} | ✓+org | Edit RFQ draft |
| POST | /rfqs/{id}/publish | ✓+org | Publish (wajib punya items, audit) |
| POST | /rfqs/{id}/close | ✓+org | Close/cancel `{ action }` |
| POST | /rfqs/{id}/invite | ✓+org | Undang supplier `{ supplier_organization_ids }` |
| GET | /opportunities | ✓+org | RFQ publik/terundang untuk supplier |
| POST | /rfqs/{rfqId}/quotations | ✓+org | Submit penawaran (server-computed total, idempotency_key) |
| GET | /quotations · /{id} | ✓+org | Penawaran supplier |
| POST | /quotations/{id}/withdraw | ✓+org | Tarik penawaran |
| POST | /quotations/{quotationId}/accept | ✓+org | Buyer terima penawaran (award + snapshot immutable) |
| POST | /quotations/{quotationId}/reject | ✓+org | Buyer tolak penawaran |
| POST | /quotations/{quotationId}/purchase-order | ✓+org | Buat PO (idempotent per quotation) |
| GET | /purchase-orders · /{id} | ✓+org | Daftar/detail PO |
| POST | /purchase-orders/{id}/transition | ✓+org | Transisi status PO (approval rank-gated) |
| GET/POST | /catalog/products | ✓+org | Kelola produk (draft/published/archived) |
| PATCH | /catalog/products/{id} | ✓+org | Update produk |
| POST | /catalog/products/{id}/archive | ✓+org | Arsipkan |
| POST/DELETE | /catalog/products/{id}/images[/{imageId}] | ✓+org | Unggah (max 6, whitelist gambar AD-11) / hapus gambar |
| POST/DELETE | /catalog/products/{id}/variants[/{variantId}] | ✓+org | Tambah / hapus varian |
| POST/PATCH | /catalog/services[/{id}] | ✓+org | Kelola jasa |
| GET | /catalog | ✓+org | Katalog organisasi (+ images & variants) |
| GET | /products | — | Katalog publik + search + filter kategori |
| GET | /products/{slug} | — | Detail produk (harga privat disembunyikan AD-3, + gambar/varian) |
| GET | /storefront/{orgSlug} | — | Storefront organisasi |
| POST | /inquiries | — | Inquiry produk/jasa (opsional login, form publik) |
| POST | /reports | — | Laporkan produk/profil (guest boleh, throttle:api) |
| GET | /product-categories | — | Kategori produk |

### E7 Messaging & Notifications

| Method | Path | Auth | Keterangan |
|---|---|---|---|
| GET/POST | /conversations | ✓+org | Daftar/buat percakapan buyer↔supplier |
| GET | /conversations/{id} · /{id}/messages | ✓+org | Detail & riwayat (participant-only) |
| POST | /conversations/{id}/messages | ✓+org | Kirim pesan (+lampiran disk privat, multipart) |
| GET | /conversations/{id}/attachments/{attachmentId} | ✓+org | Unduh lampiran (peserta saja, AD-1) |
| POST | /conversations/{id}/read | ✓+org | Tandai terbaca (clear notif) |
| POST | /businesses/{slug}/follow · DELETE | ✓ | Follow/unfollow perusahaan (+notif produk baru) |
| GET/POST/DELETE | /businesses/{slug}/reviews | ✓/— | Ulasan publik (1/user/bisnis) |
| POST/GET | /businesses/{slug}/connections · /connections[/{id}/respond] | ✓+org | Handshake koneksi bisnis |
| GET | /analytics/stats | ✓+org | Analitik organisasi (views/followers/RFQ) |
| GET | /referrals/{code} | — | Resolusi kode referral |
| GET/POST | /notifications · /notifications/unread-count | ✓ | Notifikasi user-level |
| POST | /notifications/{id}/read · /read-all | ✓ | Tandai terbaca |

### E8 Admin & Moderation (platform.role gate)

| Method | Path | Keterangan |
|---|---|---|
| GET | /admin/overview | Statistik platform |
| GET/POST | /admin/verifications[/{id}/review] | Antrean + review 5-status (anti self-approval) |
| GET | /admin/verifications/{id}/document | Unduh dokumen privat (ter-audit) |
| GET/POST | /admin/organizations[/{id}/status] | Suspensi/reinstatement |
| GET/POST | /admin/reports[/{id}/resolve] | Laporan pengguna (+tabel reports, create via POST /reports) |
| GET | /admin/audit-logs · /admin/analytics | Jejak audit & KPI |
| POST | /admin/products/{id}/feature | Featured listing `{ days }` (max 90, ter-audit) |

### E9 Billing & E10 Stats

| Method | Path | Keterangan |
|---|---|---|
| GET | /plans · /stats | Publik: daftar plan & statistik agregat |
| GET/POST | /billing · /billing/subscribe · /billing/cancel | Langganan organisasi (aktivasi hanya via admin/webhook) |
| POST | /billing/invoices/{id}/confirm | Konfirmasi manual (admin platform) |
| POST | /webhooks/payments | Webhook provider (signature verified, idempotent) |

### E12 AI — JAWARA Pintar (Tier 5)

Semua endpoint di bawah konteks organisasi (`X-Organization-Id`), throttled 10 req/menit/user, dan menghitung kuota harian per organisasi (ledger `ai_usage`). Kuota bersifat **plan-aware** (monetisasi): entitlement plan (`plan_features` key `ai_assistant`, `ai_rfq_draft`, `ai_product_description`, `ai_quotation_comparison`) meng-override default platform `config/jawara.php` → `ai.quotas`; nilai `0` menonaktifkan fitur (UI menampilkan CTA upgrade ke Billing). Output AI selalu bersifat **draft** — tidak ada endpoint AI yang menulis data bisnis; penyimpanan tetap lewat endpoint reguler (human-in-the-loop). Tanpa konfigurasi provider (`AI_PROVIDER`/`GEMINI_API_KEY`) semua fitur mengembalikan 503 dan `capabilities` melaporkan disabled agar UI menyembunyikan affordance AI.

| Method | Path | Auth | Keterangan |
|---|---|---|---|
| GET | /ai/capabilities | ✓+org | Status fitur AI + sisa kuota harian per fitur (`assistant`, `rfq_draft`, `product_description`, `quotation_comparison`) |
| POST | /ai/rfq-draft | ✓+org (rank ≥2) | Draf RFQ dari deskripsi bahasa natural → `{title, description, category_suggestion, items[]}`; simpan via POST /rfqs |
| POST | /ai/products/description | ✓+org | Copywriting deskripsi produk/jasa Bahasa Indonesia → `{description}` |
| POST | /ai/assistant/chat | ✓+org | Asisten platform grounded pada katalog & direktori publik → `{reply, references[]}` (type: product\|business + slug) |
| POST | /ai/rfqs/{rfqId}/quotation-insights | ✓+org (rank ≥2) | Analisis perbandingan penawaran pada RFQ milik org sendiri → `{analysis: {summary, insights[], recommendation}, quotations_compared}`; 422 bila belum ada penawaran aktif |

Error AI: `429` kuota harian habis · `503` AI tidak tersedia / output tidak valid / ditolak filter konten · `422` validasi input.

## State machines (AD-4)

- **RFQ**: `draft → published → closed|cancelled`, `published → awarded`
- **Quotation**: `draft → submitted → revised → accepted|rejected|withdrawn|expired`
- **PO**: `draft → pending_approval → approved → issued → acknowledged → completed|cancelled` (cancel wajib `reason`)
- Accept quotation ≠ transaksi selesai: PO adalah dokumen terpisah dengan snapshot finansial immutable (AD-3).

## Konvensi

- ID: UUID string. Tanggal: ISO-8601 UTC. Uang: decimal string + `currency` (default `IDR`).
- Konteks organisasi: header `X-Organization-Id`; server memverifikasi keanggotaan aktif.
- Semua operasi kritis (publish, accept, PO) berada dalam DB transaction + audit_logs.
