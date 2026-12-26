import { test as base, expect, type APIRequestContext, type Page, type Route } from "@playwright/test"
import fixtures from "../fixtures/content.json"

/**
 * Shared wiring for every spec:
 *  - the app and the mock API origins (kept in step with playwright.config.ts);
 *  - a `test` that keeps each page hermetic (no request leaves the machine)
 *    and bypasses Next's dev caches, so every load reflects the current
 *    mock scenario;
 *  - helpers to make content endpoints fail and to script admin calls.
 */

export const APP_PORT = Number(process.env.E2E_PORT ?? 3100)
export const API_PORT = Number(process.env.E2E_API_PORT ?? 3199)
export const APP_ORIGIN = `http://localhost:${APP_PORT}`
export const API_ORIGIN = `http://127.0.0.1:${API_PORT}`
export const API_BASE = `${API_ORIGIN}/api/v1`

export { fixtures }

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1"])

export const test = base.extend<{ hermetic: void }>({
  hermetic: [
    async ({ page }, use) => {
      // Nothing may reach a real host (analytics, fonts CDN, the live API).
      await page.route(
        (url) => !LOCAL_HOSTS.has(url.hostname),
        (route) => route.abort("blockedbyclient"),
      )
      // In dev, Next skips its fetch and page caches when the request carries
      // `cache-control: no-cache` (a hard refresh). Without it a cached copy of
      // the home page could hide the scenario a test just set.
      await page.route(
        (url) => url.origin === APP_ORIGIN && !url.pathname.startsWith("/_next/"),
        (route) => {
          const request = route.request()
          if (!request.isNavigationRequest()) return route.fallback()
          return route.continue({ headers: { ...request.headers(), "cache-control": "no-cache" } })
        },
      )
      await use()
    },
    { auto: true },
  ],
})

export { expect }

type ContentPath = "/hero/" | "/exp/" | "/skills/" | "/projects/" | "/certifications/" | "/recommendations/"

/** Makes the listed content endpoints answer with the given status until reset. */
export async function failContent(request: APIRequestContext, fail: Partial<Record<ContentPath, number>>) {
  const response = await request.post(`${API_ORIGIN}/__mock/scenario`, { data: { fail } })
  expect(response.ok()).toBe(true)
}

export async function resetMockApi(request: APIRequestContext) {
  const response = await request.post(`${API_ORIGIN}/__mock/reset`)
  expect(response.ok()).toBe(true)
}

/** Every API request the mock server saw since the last reset or scenario. */
export async function mockApiLog(request: APIRequestContext): Promise<{ method: string; path: string }[]> {
  const response = await request.get(`${API_ORIGIN}/__mock/log`)
  return response.json()
}

type Reply = { status: number; body?: unknown }
/** "METHOD /path" (path after /api/v1) -> reply. Unlisted calls go on to the mock server. */
export type AdminRoutes = Record<string, Reply | ((route: Route) => Reply)>

function corsHeaders(): Record<string, string> {
  return {
    "Access-Control-Allow-Origin": APP_ORIGIN,
    "Access-Control-Allow-Credentials": "true",
    "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  }
}

/**
 * Scripts the browser-side API calls the /fixer admin makes (login, session
 * check, saves). Returns the list of calls seen, as "METHOD /path".
 */
export async function routeAdminApi(page: Page, routes: AdminRoutes): Promise<string[]> {
  const seen: string[] = []
  await page.route(`${API_BASE}/**`, async (route) => {
    const request = route.request()
    const method = request.method()
    if (method === "OPTIONS") {
      return route.fulfill({ status: 204, headers: corsHeaders() })
    }
    const path = new URL(request.url()).pathname.slice("/api/v1".length)
    const key = `${method} ${path}`
    seen.push(key)
    const entry = routes[key]
    if (!entry) return route.fallback()
    const reply = typeof entry === "function" ? entry(route) : entry
    return route.fulfill({
      status: reply.status,
      headers: { ...corsHeaders(), "Content-Type": "application/json" },
      body: reply.body === undefined ? "" : JSON.stringify(reply.body),
    })
  })
  return seen
}

/** The admin calls that make a session valid and let every editor load. */
export const SIGNED_IN: AdminRoutes = {
  "GET /auth/me": { status: 200, body: { id: 1, email: "owner@example.com" } },
}
