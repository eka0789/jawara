# JAWARA — Architecture

Keputusan arsitektur binding dikelola sebagai **Architecture Spine** BMAD:

→ **[ARCHITECTURE-SPINE.md](_bmad-output/planning-artifacts/architecture/architecture-jawara-2026-11-21/ARCHITECTURE-SPINE.md)** — paradigm, AD-1…AD-12, conventions, stack, structural seed, capability map, deferred.

## Ringkasan

- **Paradigm**: Modular Monolith (Laravel domain modules) + Next.js App Router feature slices; REST `/api/v1`.
- **Alur permintaan privat**: Next.js (Client Component + TanStack Query) → Laravel Sanctum cookie → Controller (FormRequest) → Domain Action → Eloquent (org-scoped) → MariaDB.
- **Alur halaman publik**: Next.js Server Components (SEO metadata dinamis) → public API Laravel → DB.
- **Diagram deployment & ERD referensi**: [spec-source/JAWARA-Reference-Schema.md](spec-source/JAWARA-Reference-Schema.md).

## Dependency direction

```mermaid
flowchart LR
  UI[frontend/src/app + features] --> API[backend Http/Controllers/Api/V1]
  API --> ACT[app/Domain/*/Actions]
  ACT --> MDL[app/Models + Policies]
  MDL --> DB[(MariaDB/PostgreSQL)]
  ACT --> SRV[SearchService / Storage / Queue]
```
