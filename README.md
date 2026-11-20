# JAWARA

**Connecting Businesses. Empowering Opportunities. Building the Future.**

JAWARA adalah platform ekosistem bisnis B2B multi-tenant: direktori bisnis, supplier discovery, katalog produk & jasa, dan mesin procurement (RFQ → Quotation → Purchase Order) untuk UMKM hingga enterprise di Jawa Tengah.

- Spec sumber: [docs/spec-source/](docs/spec-source/) (Master Engineering Instructions + Phase 01–11)
- Planning BMAD: [_bmad-output/planning-artifacts/](_bmad-output/planning-artifacts/) (brief, PRD, architecture spine, epics)
- Metodologi: [METHODOLOGY.md](METHODOLOGY.md) — BMAD Method v6 + Superpowers

## Struktur Monorepo

```
jawara/
  backend/          # Laravel 12 API (modular monolith, Sanctum)
  frontend/         # Next.js 15 App Router (TS strict, Tailwind, shadcn/ui)
  infrastructure/   # Docker Compose & deployment config
  docs/             # Dokumentasi wajib spec (lihat index di bawah)
  scripts/          # Helper script development
```

## Pengembangan Lokal (Windows/XAMPP, tanpa Docker)

Prasyarat: PHP 8.2, Composer, Node 24, MariaDB (XAMPP) berjalan, Redis opsional (fallback file cache).

```bash
# Backend
cd backend
composer install
cp .env.example .env            # sesuaikan DB_DATABASE=jawara, DB_USERNAME=root, DB_PASSWORD=(kosong)
php artisan key:generate
php artisan migrate --seed
php artisan serve               # http://localhost:8000

# Frontend (terminal baru)
cd frontend
npm install
cp .env.example .env.local      # NEXT_PUBLIC_API_URL=http://localhost:8000
npm run dev                     # http://localhost:3000
```

Health check: [http://localhost:8000/api/v1/health](http://localhost:8000/api/v1/health)

## Perintah Kualitas

| Perintah | Lokasi | Fungsi |
|---|---|---|
| `composer test` / `php artisan test` | backend | Test suite (feature + unit) |
| `composer lint` (Pint) / `composer analyse` (Larastan) | backend | Style & static analysis |
| `npm run lint` | frontend | ESLint |
| `npm run build` | frontend | Production build |

## Engineering Gate

Tidak lanjut milestone bila: migrasi gagal, tests gagal, cross-tenant access mungkin, authorization tidak lengkap, operasi finansial inkonsisten, atau secret terekspos. (Sumber: spec Agent Orchestration Rules.)

## Dokumentasi

Semua dokumen wajib spec ada di [docs/](docs/): `PRODUCT_REQUIREMENTS.md`, `ARCHITECTURE.md`, `DATABASE_SCHEMA.md`, `API_CONTRACT.md`, `SECURITY.md`, `ROADMAP.md`, `DEPLOYMENT.md`, `TESTING.md`, `DECISIONS.md`.
