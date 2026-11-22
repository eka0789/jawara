# JAWARA — Security

## Model ancaman utama (B2B multi-tenant)

1. Cross-tenant data access (IDOR lintas organisasi) — mitigasi AD-1: Policy org-scoped wajib + test.
2. Privilege escalation — AD-6: Policies backend, anti-escalation role change, proteksi switch context.
3. Session/CSRF — AD-7: Sanctum cookie httpOnly + SameSite=lax + CSRF; CORS whitelist origin frontend.
4. Injection — Eloquent parameter binding; tidak ada raw query user input; validasi FormRequest.
5. XSS — React escaping default; tidak ada `dangerouslySetInnerHTML` tanpa sanitasi; cookie bukan token localStorage.
6. Upload — AD-11: whitelist mime/ext/size, nama file random, dokumen verifikasi di disk privat.
7. Brute force — rate limiting login/register/forgot (throttle middleware).
8. Financial integrity — AD-3/AD-4/AD-12: decimal, snapshot immutable, idempotency, audit log.

## Secret management

- `.env` tidak di-commit; `.env.example` berisi placeholder. CI/produksi via secret manager env.
- APP_KEY per environment; kredensial DB tidak pernah di source.

## Audit

- `audit_logs`: actor (user), action, subject type/id, before/after JSON, ip. Wajib untuk: moderasi (AD-12), procurement kritis (accept, PO issue/cancel), perubahan peran/keanggotaan.

## AI (Tier 5, JAWARA Pintar)

- Output AI selalu **data-only**: tervalidasi post-generation (JSON schema + batas panjang/jumlah) dan tidak pernah menulis data bisnis — konfirmasi manusia wajib (human-in-the-loop) melalui endpoint RFQ/katalog reguler.
- Grounding asisten hanya data **publik** (katalog & direktori berstatus published); data privat organisasi (RFQ, quotation, PO, member) tidak pernah di-inject ke prompt — isolasi lintas-tenant mustahil terlewati secara konstruksi.
- Pengecualian terkendali: analisis penawaran AI sengaja meng-inject data privat **milik organisasi itu sendiri** (quotation pada RFQ-nya) — kepemilikan RFQ diverifikasi `Rfq::forOrganization` (AD-1) sebelum generasi; RFQ organisasi lain → 404; hasil hanya untuk org pemilik (rank procurement ≥2).
- Konten user tidak pernah masuk `systemInstruction`; system prompt memerintahkan mengabaikan instruksi tertanam dalam data referensi (mitigasi prompt-injection).
- API key provider (`GEMINI_API_KEY`) hanya di env server, tidak pernah dikirim ke frontend; key kosong → driver `NullAiProvider` (fail-closed, 503).
- Kendali biaya/abuse: throttle 10 req/menit/user + kuota harian per organisasi (ledger append-only `ai_usage`, konfigurasi `ai.quotas`).
- Degradasi aman: `capabilities` memungkinkan frontend menyembunyikan affordance AI tanpa konfigurasi; tidak pernah ada jawaban palsu/fallback mengarang.

## Checklist rilis (dipakai QA Phase 11)

- [ ] Cross-tenant tests hijau (semua resource privat)
- [ ] RBAC tests hijau (semua peran)
- [ ] Rate limit aktif di auth & submission
- [ ] Upload whitelist diverifikasi
- [ ] Tidak ada secret di repo (`git log` scan)
- [ ] Audit log terisi untuk aksi kritis
