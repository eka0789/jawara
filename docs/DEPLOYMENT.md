# JAWARA — Deployment

## Local dev (Windows/XAMPP, tanpa Docker)

Prasyarat: PHP 8.2 + Composer, Node 24, MariaDB (XAMPP MySQL) berjalan di port 3306, Redis opsional.

1. Buat database `jawara`: `C:/xampp/mysql/bin/mysql.exe -u root -e "CREATE DATABASE jawara CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"`
2. Backend: `cd backend && composer install && cp .env.example .env && php artisan key:generate && php artisan migrate --seed && php artisan serve` → http://localhost:8000
3. Frontend: `cd frontend && npm install && cp .env.example .env.local && npm run dev` → http://localhost:3000
4. Health: `curl http://localhost:8000/api/v1/health`

Cache/queue: default `file`/`sync` agar tanpa Redis; bila Redis hidup set `CACHE_STORE=redis`, `QUEUE_CONNECTION=redis`.

## Docker (parity produksi — authored, dijalankan di host ber-Docker)

`infrastructure/docker-compose.yml`: app (php-fpm), nginx, mariadb/postgres, redis, meilisearch (opsional), frontend (node build + start). Lihat file untuk variabel env.

## Produksi (target)

- Frontend: Vercel (atau node container) — env `NEXT_PUBLIC_API_URL`.
- Backend: container PHP (php-fpm + nginx) di VPS; DB managed PostgreSQL 16 (migrasi portabel — swap `DB_CONNECTION=pgsql`), Redis managed.
- Eksperimen RLS PostgreSQL sebagai defense-in-depth tambahan (opsional, AD-1).
- SSL via reverse proxy (Caddy/Traefik/Nginx+certbot), domain `jawara.biz.id` + `api.jawara.biz.id`.
- Backup: dump DB harian + restore drill (spec Phase 11); health checks & monitoring error.
- Rollback: image tag sebelumnya + migrasi down-guard (migrasi wajib reversible-safe).

## Variabel environment backend (wajib)

`APP_KEY, APP_ENV, APP_URL, DB_CONNECTION, DB_DATABASE, DB_USERNAME, DB_PASSWORD, CACHE_STORE, QUEUE_CONNECTION, SESSION_DRIVER, SANCTUM_STATEFUL_DOMAINS, SESSION_DOMAIN, FRONTEND_URL, FILESYSTEM_DISK`

## Frontend

`NEXT_PUBLIC_API_URL, NEXT_PUBLIC_APP_URL`
