import { expect, test } from "@playwright/test";

// Tier 4: E2E specs covering the core public + auth flows. These require
// both servers running locally (backend :8000, frontend :3000) — run with:
//   cd frontend && npx playwright install chromium && npm run e2e
// Seeding: the specs register unique users per run (no shared state).

const FRONTEND = process.env.E2E_BASE_URL ?? "http://localhost:3000";

test.describe("public discovery", () => {
  test("homepage renders hero and CTAs", async ({ page }) => {
    await page.goto(FRONTEND);
    await expect(page.getByRole("heading", { name: /Connecting Businesses/ })).toBeVisible();
    // Copy hero pasca-redesign premium (spek lama: "Jelajahi Direktori").
    await expect(page.getByRole("link", { name: "Telusuri Katalog Produk" })).toBeVisible();
  });

  test("directory page renders with search form", async ({ page }) => {
    await page.goto(`${FRONTEND}/directory`);
    await expect(page.getByRole("heading", { name: "Direktori Bisnis" })).toBeVisible();
    // Accessible name dari label (placeholder-nya "Cari nama perusahaan, ...").
    await expect(page.getByRole("searchbox", { name: "Cari perusahaan atau produk" })).toBeVisible();
  });

  test("products catalog renders", async ({ page }) => {
    await page.goto(`${FRONTEND}/products`);
    await expect(page.getByRole("heading", { name: /Katalog Produk/ })).toBeVisible();
  });

  test("robots and sitemap respond", async ({ request }) => {
    const robots = await request.get(`${FRONTEND}/robots.txt`);
    expect(robots.status()).toBe(200);
    const sitemap = await request.get(`${FRONTEND}/sitemap.xml`);
    expect(sitemap.status()).toBe(200);
  });
});

test.describe("auth flows", () => {
  test("register shows verification notice", async ({ page }) => {
    const unique = Date.now();
    await page.goto(`${FRONTEND}/register`);
    await page.getByLabel("Nama lengkap").fill(`E2E User ${unique}`);
    await page.getByLabel("Email").fill(`e2e-${unique}@example.test`);
    await page.getByLabel("Password", { exact: true }).fill("QaE2E123!");
    // Copy tombol aktual: "Buat Akun" (spek lama: "Daftar").
    await page.getByRole("button", { name: "Buat Akun", exact: true }).click();
    await expect(page.getByText("Registrasi berhasil")).toBeVisible();
  });

  test("forgot password page sends reset link message", async ({ page }) => {
    await page.goto(`${FRONTEND}/forgot-password`);
    await page.getByLabel("Email").fill("nobody@example.test");
    // Copy tombol aktual: "Kirim Tautan Reset" (kapital T/R).
    await page.getByRole("button", { name: /Kirim Tautan Reset/ }).click();
    await expect(page.getByText(/Periksa email Anda/)).toBeVisible();
  });

  test("wrong password shows Indonesian error", async ({ page }) => {
    await page.goto(`${FRONTEND}/login`);
    await page.getByLabel("Email").fill("e2e-wrongpass@example.test");
    await page.getByLabel("Password").fill("SalahTotal!");
    await page.getByRole("button", { name: "Masuk", exact: true }).click();
    await expect(page.getByText(/Email atau password salah/)).toBeVisible();
  });
});

test.describe("gates", () => {
  test("admin portal denies non-staff", async ({ page }) => {
    await page.goto(`${FRONTEND}/admin`);
    await expect(page.getByText(/Akses ditolak/)).toBeVisible({ timeout: 15000 });
  });
});
