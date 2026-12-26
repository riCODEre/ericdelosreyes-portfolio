import { describe, expect, it } from "vitest"
import type { Event } from "@sentry/nextjs"
import { SENTRY_COMMON_OPTIONS, scrubEvent } from "@/lib/sentry"

describe("scrubEvent", () => {
  it("strips cookies, credential headers and query strings from the request", () => {
    const event: Event = {
      request: {
        url: "https://ericdelosreyes.com/fixer?expired=1",
        query_string: "expired=1",
        cookies: { access_token: "secret" },
        headers: { Cookie: "access_token=secret", Authorization: "Bearer x", "user-agent": "test" },
      },
    }
    const scrubbed = scrubEvent(event)
    expect(scrubbed.request).toEqual({
      url: "https://ericdelosreyes.com/fixer",
      headers: { "user-agent": "test" },
    })
  })

  it("keeps only an opaque user id, never an email or IP", () => {
    expect(scrubEvent({ user: { id: "7", email: "a@b.c", ip_address: "1.2.3.4" } }).user).toEqual({ id: "7" })
    expect(scrubEvent({ user: { ip_address: "1.2.3.4" } }).user).toBeUndefined()
  })

  it("leaves an event without request or user untouched", () => {
    const event: Event = { message: "boom" }
    expect(scrubEvent(event)).toEqual({ message: "boom" })
  })

  it("never sends default PII and scrubs errors and transactions", () => {
    expect(SENTRY_COMMON_OPTIONS.sendDefaultPii).toBe(false)
    expect(SENTRY_COMMON_OPTIONS.beforeSend).toBe(scrubEvent)
    expect(SENTRY_COMMON_OPTIONS.beforeSendTransaction).toBe(scrubEvent)
  })
})
