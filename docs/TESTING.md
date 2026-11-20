# JAWARA — Testing

## Strategi

- **Backend (PHPUnit/Pest via Laravel test runner)**:
  - Unit: Domain Actions (state machine procurement, kalkulasi total, RBAC helper).
  - Feature API: happy path + validasi + auth per endpoint.
  - **Cross-tenant isolation tests** (wajib per resource privat — Engineering Gate).
  - RBAC tests: matrix peran × aksi.
  - Concurrency: accept quotation ganda hanya satu sukses (transaction + lock).
- **Frontend**: ESLint + tsc strict + build; smoke test manual per milestone; Playwright menyusul (Phase 11).

## Konvensi

- Nama test menggambarkan perilaku: `test_buyer_cannot_read_other_organization_rfq`.
- Database testing: `RefreshDatabase` + factory; TIDAK ada mock data produksi.
- Setiap story E2+ ditutup dengan test hijau sebelum commit (Superpowers TDD).

## Menjalankan

```bash
cd backend
php artisan test                    # semua
php artisan test --filter=Tenant    # isolation suite
composer lint && composer analyse   # Pint + Larastan
cd ../frontend && npm run lint && npm run build
```

## Status terakhir

Di-update di ringkasan tiap milestone (lihat hasil validasi di akhir sesi).
