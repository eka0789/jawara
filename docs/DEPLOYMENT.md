# JAWARA — Deployment Runbook

Runbook produksi lengkap (Phase 11 + audit production-readiness 2026-11-22). Target referensi: satu VPS dengan Docker Compose (`infrastructure/docker-compose.yml`), domain `jawara.biz.id` (frontend) + `api.jawara.biz.id` (API).

## 1. Local dev (Windows/XAMPP, tanpa Docker)

Prasyarat: PHP 8.2 + Composer, Node 22+, MariaDB (XAMPP MySQL) berjalan di port 3306, Redis opsional.

1. Buat database `jawara`: `C:/xampp/mysql/bin/mysql.exe -u root -e "CREATE DATABASE jawara CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"`
2. Backend: `cd backend && composer install && cp .env.example .env && php artisan key:generate && php artisan migrate --seed && php artisan serve` → http://localhost:8000
3. Frontend: `cd frontend && npm install && cp .env.example .env.local && npm run dev` → http://localhost:3000
4. Health: `curl http://localhost:8000/api/v1/health`

Cache/queue: default `database`/`sync` agar tanpa Redis; bila Redis hidup set `CACHE_STORE=redis`, `QUEUE_CONNECTION=redis`.

## 2. Arsitektur produksi (Docker Compose)

Services (semua didefinisikan di `infrastructure/docker-compose.yml`):

| Service | Fungsi | Catatan operasi |
|---|---|---|
| `app` | php-fpm + config/route cache di **runtime** (entrypoint) | config:cache sengaja TIDAK di build-time — env baru langsung efektif setelah restart container |
| `nginx` | HTTP front, proxy `/app/*` → Reverb (websocket) | TLS terminate di reverse proxy luar (bagian 4) |
| `db` | MariaDB 11 | volume `db-data` |
| `redis` | cache/queue/session | volume `redis-data` |
| `worker` | `queue:work --tries=3 --backoff=5` | restart `unless-stopped` |
| `scheduler` | `schedule:work` (quotations:expire 01:00, onboarding email 07:00, AI embedding index 02:30) | pengganti cron di topologi Docker |
| `reverb` | `reverb:start --port=8080` | realtime pesan; broadcast mati-matian aman — `BROADCAST_CONNECTION=log` bila belum dipakai |
| `frontend` | Next.js standalone | **`NEXT_PUBLIC_API_URL` + `NEXT_PUBLIC_APP_URL` wajib lewat `build.args`** (compile-time inlined) |

DB di semua dokumen/template adalah **MariaDB** (konsisten dengan CI service, backup script, dan komposisi compose); PostgreSQL tetap portabel bila suatu saat pindah ke managed PG.

## 3. Langkah deploy pertama (VPS)

```bash
# 1. Ambil repo + template env
git clone git@github.com:eka0789/jawara.git && cd jawara
cp backend/.env.production.example backend/.env   # ISI SEMUA NILAI (lihat bagian 5)
# 2. Build & start
docker compose -f infrastructure/docker-compose.yml --env-file backend/.env up -d --build
# 3. Migrasi + seed (seeders idempotent — aman diulang)
docker compose -f infrastructure/docker-compose.yml exec app php artisan migrate --force --seed
# 4. Smoke test (bagian 7)
```

## 4. TLS / HTTPS

TLS terminate di reverse proxy depan (Caddy/Traefik/nginx + certbot), lalu forward ke `nginx:80` (API) dan `frontend:3000` (SPA). Contoh Caddyfile minimal:

```
api.jawara.biz.id {
    reverse_proxy 127.0.0.1:8000
}
jawara.biz.id, www.jawara.biz.id {
    reverse_proxy 127.0.0.1:3000
}
```

- HSTS sudah dikirim aplikasi (`SecurityHeaders` middleware, production only) — pastikan proxy TIDAK menghapusnya.
- Cookie wajib HTTPS: `SESSION_SECURE_COOKIE=true`, `SESSION_DOMAIN=.jawara.biz.id` (sudah di template).
- `REVERB_SCHEME=https`, `REVERB_HOST=api.jawara.biz.id`, `REVERB_PORT=443` agar browser membuka websocket via TLS.

## 5. Environment produksi (wajib terisi)

Sumber: `backend/.env.production.example`. Yang paling sering terlewat:

- `APP_KEY` (`php artisan key:generate --force`), `APP_DEBUG=false`
- `FRONTEND_URL=https://jawara.biz.id` + `SANCTUM_STATEFUL_DOMAINS=jawara.biz.id,www.jawara.biz.id` — tanpa ini login SPA gagal
- `XENDIT_SECRET_KEY` — wajib hanya bila `PAYMENT_PROVIDER=xendit` (fail-closed tanpa itu)
- `BROADCAST_CONNECTION=reverb` + `REVERB_APP_ID/KEY/SECRET/HOST/PORT/SCHEME` — realtime pesan; `log` jika Reverb belum diaktifkan
- `GEMINI_API_KEY` + `AI_PROVIDER=gemini` — mengaktifkan JAWARA Pintar; verifikasi: `php artisan jawara:ai-index-embeddings` (menolak dengan pesan jelas bila belum diisi)
- Frontend: `NEXT_PUBLIC_API_URL=https://api.jawara.biz.id`, `NEXT_PUBLIC_APP_URL=https://jawara.biz.id` (build args, bukan runtime env)

## 6. Backup & Recovery (Phase 11)

1. Backup harian: `./scripts/backup-database.sh` (cron 02:15 / atau host cron) — dump gzip ke `storage/backups`; bekerja bare-metal maupun Docker.
2. **Off-box copy wajib** (audit): contoh `rsync -az storage/backups/jawara-*.sql.gz backup@backup-host:/srv/jawara-backups/` — backup di disk yang sama bukan backup.
3. Restore drill **wajib diuji sebelum go-live**: `./scripts/backup-database.sh --restore <file>` (konfirmasi ketik RESTORE).
4. Rotation: minimal 7 harian + 4 mingguan.
5. Volume Docker (db-data, redis-data, storage uploads): sertakan direktori `backend/storage` (uploads/verifikasi) dalam rsync off-box yang sama.

## 7. Health & post-deploy smoke test

```bash
curl -s https://api.jawara.biz.id/api/v1/health | jq   # status=ok, checks.database=ok, queue counters
curl -s -o /dev/null -w '%{http_code}\n' https://jawara.biz.id/login        # 200
curl -s -o /dev/null -w '%{http_code}\n' https://api.jawara.biz.id/api/v1/stats   # 200
```

- `GET /api/v1/health` → app + database + cache; `queue.pending_jobs/failed_jobs` informatif (monitor via alerting, bukan gate).
- Pasang uptime monitor pada `/api/v1/health`.
- Log: `LOG_LEVEL=error`; `docker compose logs -f worker` untuk queue; tidak ada secret/PII yang di-log (ter-audit 2026-11-22).
- Error monitoring (opsional tapi disarankan): Sentry/Flare.

## 8. Rollback

1. Deploy image tag sebelumnya (build dengan tag versioning) atau `git revert` + rebuild.
2. Migrasi reversible-safe (`down()` diuji); rollback data = restore backup terakhir.
3. Frontend: redeploy versi sebelumnya (Vercel) atau rebuild image dengan commit sebelumnya.
4. AI gagal tanpa memengaruhi core: endpoint AI 503 + tombol disembunyikan otomatis — tidak perlu rollback untuk isu AI.

## 9. Checklist go-live (Phase 11 + audit 2026-11-22)

- [ ] APP_DEBUG=false, APP_ENV=production, APP_KEY terisi
- [ ] TLS aktif di kedua domain + HSTS lolos dari proxy
- [ ] `migrate --force --seed` sukses; seeders idempotent (aman diulang)
- [ ] PLATFORM_ADMIN_EMAIL/PASSWORD di-set → admin platform siap
- [ ] Frontend build dengan build.args NEXT_PUBLIC_API_URL/APP_URL yang benar (cek: view-source bukan localhost)
- [ ] Queue worker + scheduler + reverb jalan sebagai service (`docker compose ps`)
- [ ] Backup cron + **restore drill lulus** + salinan off-box aktif
- [ ] Health endpoint termonitor; smoke test bagian 7 lulus
- [ ] Webhook secret di-set bila provider eksternal digunakan
- [ ] AI: `GEMINI_API_KEY` terisi + `jawara:ai-index-embeddings` sukses (atau terdokumentasi sebagai fitur off)
- [ ] Cross-tenant & RBAC test suite hijau di CI
