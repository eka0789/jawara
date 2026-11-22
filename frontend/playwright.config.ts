import { defineConfig, devices } from "@playwright/test";

// Tier 4: E2E config. Requires backend (:8000) + frontend (:3000) running.
//   cd frontend && npx playwright install chromium && npm run e2e
export default defineConfig({
  testDir: "./e2e",
  timeout: 30000,
  retries: 1,
  // Dev/CI backend memakai `artisan serve` single-threaded — request
  // terserialisasi dan alur CSRF-retry bisa memakan >5s; beri kelonggaran.
  expect: { timeout: 15000 },
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000",
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  // Do not start the webServer here — the servers must already be running
  // (backend `php artisan serve` + frontend `npm run dev` or a built server).
});
