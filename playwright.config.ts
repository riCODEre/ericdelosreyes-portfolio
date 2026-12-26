import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end smoke for the portfolio. It answers one question before a deploy:
 * is anything obviously broken? It is deliberately not exhaustive.
 *
 * The suite never touches the live API. Playwright starts two servers:
 *  1. e2e/mock-api/server.mjs, a stand-in API on 127.0.0.1:3199 that serves
 *     e2e/fixtures/content.json (the home page reads it on the server);
 *  2. `next dev` on :3100 with NEXT_PUBLIC_BACKEND_URL pointed at the mock.
 * Port 3100 keeps clear of the dev servers that usually run on :3000/:3001.
 * Browser-side admin calls are scripted per test with page.route().
 *
 * Settings carried over from the Viro frontends (P0001, P0004):
 *  - Never `waitUntil: "networkidle"`: the dev server's HMR websocket keeps the
 *    connection open forever. Wait on a selector instead.
 *  - The mobile project is 820x1180 (iPad portrait), not a phone: layouts
 *    branch at Tailwind `lg:` (1024px), and 820 is the width that tells the
 *    two layouts apart.
 *
 * Point the suite at an already-running app with E2E_BASE_URL (no servers are
 * started then; that app must use the mock API for the content specs to pass).
 */
const APP_PORT = Number(process.env.E2E_PORT ?? 3100);
const API_PORT = Number(process.env.E2E_API_PORT ?? 3199);
const EXTERNAL_BASE_URL = process.env.E2E_BASE_URL;
const BASE_URL = EXTERNAL_BASE_URL ?? `http://localhost:${APP_PORT}`;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  // `next dev` compiles routes on demand from one process; too many workers
  // make it drop connections mid-run, which looks exactly like a real failure.
  workers: process.env.CI ? 2 : 4,
  // One retry absorbs a dropped dev-server request without hiding a test that
  // fails twice in a row; Playwright reports such tests as "flaky".
  retries: 1,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : [["list"]],
  timeout: 45_000,
  expect: { timeout: 10_000 },

  use: {
    baseURL: BASE_URL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    // The dev server compiles a route on first hit, which can take seconds.
    actionTimeout: 15_000,
    navigationTimeout: 45_000,
    colorScheme: "dark",
  },

  projects: [
    {
      name: "desktop",
      testIgnore: /degraded\.spec\.ts/,
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "mobile",
      testIgnore: /degraded\.spec\.ts/,
      use: { ...devices["Desktop Chrome"], viewport: { width: 820, height: 1180 }, hasTouch: true },
    },
    // Specs that switch the shared mock API into a failure mode run alone,
    // after the others, so no parallel test sees a broken section by accident.
    {
      name: "degraded",
      testMatch: /degraded\.spec\.ts/,
      dependencies: ["desktop", "mobile"],
      fullyParallel: false,
      use: { ...devices["Desktop Chrome"] },
    },
  ],

  webServer: EXTERNAL_BASE_URL
    ? undefined
    : [
        {
          command: "node e2e/mock-api/server.mjs",
          url: `http://127.0.0.1:${API_PORT}/__mock/health`,
          env: { E2E_API_PORT: String(API_PORT) },
          reuseExistingServer: false,
          timeout: 15_000,
          stdout: "ignore",
          stderr: "pipe",
        },
        {
          command: `npx next dev -p ${APP_PORT}`,
          url: BASE_URL,
          env: {
            // Overrides .env.local: the live API must never be hit from a test run.
            NEXT_PUBLIC_BACKEND_URL: `http://127.0.0.1:${API_PORT}/api/v1`,
            NEXT_PUBLIC_SITE_URL: BASE_URL,
            NEXT_TELEMETRY_DISABLED: "1",
          },
          reuseExistingServer: false,
          timeout: 180_000,
          stdout: "ignore",
          stderr: "pipe",
        },
      ],
});
