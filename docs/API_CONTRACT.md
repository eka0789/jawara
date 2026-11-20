# JAWARA — API Contract v1

Semua endpoint di bawah prefix `/api/v1`. Auth: Sanctum SPA cookie (CSRF via `/sanctum/csrf-cookie`). Context organisasi privat: header `X-Organization-Id` (divalidasi keanggotaan server-side).

## Envelope

```jsonc
// sukses tunggal
{ "data": { ... } }
// koleksi terpaginasi
{ "data": [ ... ], "meta": { "current_page", "last_page", "per_page", "total" } }
// error
{ "message": "human readable", "errors": { "field": ["msg"] } }   // 422/4xx
```

## Route groups (dari spec)

`/auth/*`, `/users/*`, `/organizations/*`, `/businesses/*`, `/categories/*`, `/suppliers/*`, `/products/*`, `/services/*`, `/rfqs/*`, `/quotations/*`, `/purchase-orders/*`, `/conversations/*`, `/messages/*`, `/notifications/*`, `/admin/*`.

## Endpoint MVP (di-update per epic selesai)

| Method | Path | Auth | Keterangan |
|---|---|---|---|
| GET | /health | — | Health check (db, redis, app) |
| POST | /auth/register | — | Daftar user + verifikasi email |
| POST | /auth/login | — | Login (rate limited) |
| POST | /auth/logout | ✓ | Logout sesi saat ini |
| GET | /auth/me | ✓ | Profil user + organisasi keanggotaan |
| POST | /auth/email/verify | ✓ | Verifikasi token email |
| POST | /auth/password/forgot / reset | — | Reset password |
| GET/POST | /organizations | ✓ | Daftar organisasi saya / buat organisasi |
| GET/PATCH | /organizations/{id} | ✓ | Detail / update (owner/admin) |
| POST | /organizations/{id}/switch | ✓ | Set context organisasi aktif |
| GET/POST | /organizations/{id}/members | ✓ | Anggota + invite |
| DELETE | /organizations/{id}/members/{userId} | ✓ | Keluarkan anggota (policy) |
| PATCH | /organizations/{id}/members/{userId}/role | ✓ | Ganti peran (anti-escalation) |
