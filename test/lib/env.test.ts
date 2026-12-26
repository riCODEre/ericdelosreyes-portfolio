import { describe, expect, it } from "vitest"
import { PROD_BACKEND_URL, PROD_SITE_URL, resolveEnv, validateEnv } from "@/lib/env"

const dev = { production: false }
const prod = { production: true }

describe("validateEnv", () => {
  it("accepts the live values", () => {
    expect(validateEnv({ NEXT_PUBLIC_BACKEND_URL: PROD_BACKEND_URL }, prod)).toEqual([])
    expect(
      validateEnv({ NEXT_PUBLIC_BACKEND_URL: PROD_BACKEND_URL, NEXT_PUBLIC_SITE_URL: PROD_SITE_URL }, prod),
    ).toEqual([])
  })

  it("requires the backend URL", () => {
    const problems = validateEnv({}, dev)
    expect(problems).toHaveLength(1)
    expect(problems[0]).toMatch(/NEXT_PUBLIC_BACKEND_URL is not set/)
    expect(validateEnv({ NEXT_PUBLIC_BACKEND_URL: "   " }, dev)[0]).toMatch(/not set/)
  })

  it("rejects a backend URL that is not http(s)", () => {
    expect(validateEnv({ NEXT_PUBLIC_BACKEND_URL: "api.example.com/api/v1" }, dev)[0]).toMatch(/full http\(s\) URL/)
    expect(validateEnv({ NEXT_PUBLIC_BACKEND_URL: "ftp://example.com/api/v1" }, dev)[0]).toMatch(/full http\(s\) URL/)
  })

  it("requires the /api/v1 suffix (a trailing slash is fine)", () => {
    expect(validateEnv({ NEXT_PUBLIC_BACKEND_URL: "https://api.example.com" }, dev)[0]).toMatch(/\/api\/v1/)
    expect(validateEnv({ NEXT_PUBLIC_BACKEND_URL: "https://api.example.com/api/v1/" }, dev)).toEqual([])
  })

  it("requires https in a production build, except for a local backend", () => {
    expect(validateEnv({ NEXT_PUBLIC_BACKEND_URL: "http://api.example.com/api/v1" }, prod)[0]).toMatch(/https/)
    expect(validateEnv({ NEXT_PUBLIC_BACKEND_URL: "http://api.example.com/api/v1" }, dev)).toEqual([])
    expect(validateEnv({ NEXT_PUBLIC_BACKEND_URL: "http://localhost:8000/api/v1" }, prod)).toEqual([])
    expect(validateEnv({ NEXT_PUBLIC_BACKEND_URL: "http://127.0.0.1:9/api/v1" }, prod)).toEqual([])
  })

  it("checks the optional site URL is a bare origin", () => {
    const backend = { NEXT_PUBLIC_BACKEND_URL: PROD_BACKEND_URL }
    expect(validateEnv({ ...backend, NEXT_PUBLIC_SITE_URL: "example" }, dev)[0]).toMatch(/full http\(s\) URL/)
    expect(validateEnv({ ...backend, NEXT_PUBLIC_SITE_URL: "https://example.com/blog" }, dev)[0]).toMatch(/origin only/)
    expect(validateEnv({ ...backend, NEXT_PUBLIC_SITE_URL: "https://example.com?x=1" }, dev)[0]).toMatch(/origin only/)
    expect(validateEnv({ ...backend, NEXT_PUBLIC_SITE_URL: "https://staging.example.com/" }, dev)).toEqual([])
  })

  it("accepts an unset or valid Sentry DSN", () => {
    const backend = { NEXT_PUBLIC_BACKEND_URL: PROD_BACKEND_URL }
    expect(validateEnv({ ...backend, NEXT_PUBLIC_SENTRY_DSN: "" }, prod)).toEqual([])
    expect(validateEnv({ ...backend, NEXT_PUBLIC_SENTRY_DSN: "https://abc@o0.ingest.sentry.io/0" }, prod)).toEqual([])
    expect(validateEnv({ ...backend, NEXT_PUBLIC_SENTRY_DSN: "https://abc@o1.ingest.de.sentry.io/42" }, prod)).toEqual([])
  })

  it("rejects a malformed Sentry DSN", () => {
    const backend = { NEXT_PUBLIC_BACKEND_URL: PROD_BACKEND_URL }
    expect(validateEnv({ ...backend, NEXT_PUBLIC_SENTRY_DSN: "not a url" }, dev)[0]).toMatch(/NEXT_PUBLIC_SENTRY_DSN must be a full/)
    expect(validateEnv({ ...backend, NEXT_PUBLIC_SENTRY_DSN: " https://abc@o0.ingest.sentry.io/0" }, dev)[0]).toMatch(/no spaces/)
    expect(validateEnv({ ...backend, NEXT_PUBLIC_SENTRY_DSN: "https://o0.ingest.sentry.io/0" }, dev)[0]).toMatch(/Client Keys/)
    expect(validateEnv({ ...backend, NEXT_PUBLIC_SENTRY_DSN: "https://abc@o0.ingest.sentry.io/" }, dev)[0]).toMatch(/Client Keys/)
  })

  it("lists every problem at once", () => {
    expect(validateEnv({ NEXT_PUBLIC_SITE_URL: "nope" }, dev)).toHaveLength(2)
  })
})

describe("resolveEnv", () => {
  it("falls back to the live origins when unset", () => {
    expect(resolveEnv({})).toEqual({ backendUrl: PROD_BACKEND_URL, siteUrl: PROD_SITE_URL, sentryDsn: null })
  })

  it("trims values and drops a trailing slash", () => {
    expect(
      resolveEnv({ NEXT_PUBLIC_BACKEND_URL: " http://localhost:8000/api/v1/ ", NEXT_PUBLIC_SITE_URL: "https://a.test/" }),
    ).toEqual({ backendUrl: "http://localhost:8000/api/v1", siteUrl: "https://a.test", sentryDsn: null })
  })

  it("returns the Sentry DSN only when set", () => {
    const dsn = "https://abc@o0.ingest.sentry.io/0"
    expect(resolveEnv({ NEXT_PUBLIC_SENTRY_DSN: dsn }).sentryDsn).toBe(dsn)
    expect(resolveEnv({ NEXT_PUBLIC_SENTRY_DSN: "  " }).sentryDsn).toBeNull()
  })
})
