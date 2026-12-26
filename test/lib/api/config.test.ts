import { afterEach, describe, expect, it, vi } from "vitest"
import { BACKEND_URL, ENDPOINTS, isRetryableStatus, retryDelay } from "@/lib/api/config"

describe("BACKEND_URL", () => {
  it("comes from NEXT_PUBLIC_BACKEND_URL without a trailing slash", () => {
    expect(BACKEND_URL).toBe("http://api.unit.test/api/v1")
  })
})

describe("ENDPOINTS", () => {
  it("keeps the trailing slash the API expects on collection paths", () => {
    for (const key of ["hero", "experience", "skills", "projects", "certifications", "recommendations"] as const) {
      expect(ENDPOINTS[key]).toMatch(/^\/[a-z]+\/$/)
    }
  })

  it("puts every auth call under /auth/", () => {
    expect([ENDPOINTS.login, ENDPOINTS.logout, ENDPOINTS.me].every((path) => path.startsWith("/auth/"))).toBe(true)
  })
})

describe("isRetryableStatus", () => {
  it("retries when no response came back", () => {
    expect(isRetryableStatus(undefined)).toBe(true)
  })

  it.each([500, 502, 503, 504, 599])("retries %i", (status) => {
    expect(isRetryableStatus(status)).toBe(true)
  })

  it.each([200, 400, 401, 403, 404, 409, 422, 429, 501])("does not retry %i", (status) => {
    expect(isRetryableStatus(status)).toBe(false)
  })
})

describe("retryDelay", () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it("backs off 400ms then 1200ms", () => {
    vi.spyOn(Math, "random").mockReturnValue(0)
    expect(retryDelay(1)).toBe(400)
    expect(retryDelay(2)).toBe(1200)
  })

  it("adds under 200ms of jitter", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.999)
    expect(retryDelay(1)).toBeGreaterThan(599)
    expect(retryDelay(1)).toBeLessThan(600)
  })
})
