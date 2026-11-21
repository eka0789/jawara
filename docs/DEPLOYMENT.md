# JAWARA — Deployment

## Local dev (Windows/XAMPP, tanpa Docker)

Prasyarat: PHP 8.2 + Composer, Node 22+, MariaDB (XAMPP MySQL) berjalan di port 3306, Redis opsional.

1. Buat database `jawara`: `C:/xampp/mysql/bin/mysql.exe -u root -e "CREATE DATABASE jawara CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"`
2. Backend: `cd backend && composer install && cp .env.example .env && php artisan key:generate && php artisan migrate --seed && php artisan serve` → http://localhost:8000
3. Frontend: `cd frontend && npm install && cp .env.example .env.local && npm run dev` → http://localhost:3000
4. Health: `curl http://localhost:8000/api/v1/health`

Cache/queue: default `database`/`sync` agar tanpa Redis; bila Redis hidup set `CACHE_STORE=redis`, `QUEUE_CONNECTION=redis`.

## Docker (parity produksi — dijalankan di host ber-Docker)

`infrastructure/docker-compose.yml`: app (php-fpm), nginx, mariadb, redis, worker (queue), frontend (node standalone). Lihat file untuk variabel env. Build image: `docker compose build && docker compose up -d`.

## Produksi (target jawara.biz.id)

- **Frontend**: Vercel (atau node container) — env `NEXT_PUBLIC_API_URL=https://api.jawara.biz.id`.
- **Backend**: container PHP (php-fpm + nginx) di VPS; DB managed PostgreSQL 16 (swap `DB_CONNECTION=pgsql`, migrasi portabel) atau MariaDB terkelola; Redis managed.
- **Environment**: gunakan `backend/.env.production.example` sebagai template — semua secret diisi via secret manager, tidak pernah commit.
- **SSL**: reverse proxy (Nginx + certbot / Caddy / Traefik), domain `jawara.biz.id` + `api.jawara.biz.id`. HSTS otomatis aktif via SecurityHeaders middleware di produksi.
- **Queue worker**: `php artisan queue:work --tries=3` (service supervisor / docker worker service).
- **Scheduler**: cron `* * * * * php artisan schedule:run` (quotations:expire nightly).
- **Email**: SMTP production (MAIL_* env); email verifikasi & reset wajib jalan.
- **Storage**: disk `s3` untuk produksi — dokumen verifikasi & lampiran chat di bucket PRIVAT; logo di bucket publik.

## Backup & Recovery (Phase 11)

1. Backup harian: `./scripts/backup-database.sh` (cron 02:15) — dump gzip ke `storage/backups`, simpan salinan off-box.
2. Restore drill wajib diuji sebelum go-live: `./scripts/backup-database.sh --restore <file>` (konfirmasi RESTORE).
3. Rotation: minimal 7 backup harian + 4 mingguan.

## Health & Monitoring

- Health endpoint: `GET /api/v1/health` (app, database, cache) — pasang di uptime monitor.
- Log: `LOG_LEVEL=error` produksi; tail via `php artisan pail` saat debugging.
- Error monitoring: pasang Sentry/Flare (opsional, env APP_* ready).

## Rollback

1. Deploy image tag sebelumnya (docker compose + tag versioning) atau `git revert` + rebuild.
2. Migrasi wajib reversible-safe (`down()` diuji); rollback data = restore backup terakhir.
3. Frontend: redeploy versi sebelumnya di Vercel.

## Checklist go-live (Phase 11)

- [ ] APP_DEBUG=false, APP_ENV=production
- [ ] SSL aktif + HSTS (otomatis via middleware)
- [ ] Migrasi dijalankan dengan `--force` + seed roles/categories/locations/plans
- [ ] PLATFORM_ADMIN_EMAIL/PASSWORD di-set → admin platform siap
- [ ] Backup cron + restore drill lulus
- [ ] Health endpoint termonitor
- [ ] Queue worker + scheduler jalan sebagai service
- [ ] Webhook payment secret di-set bila provider eksternal digunakan
- [ ] Cross-tenant & RBAC test suite hijau di CI
