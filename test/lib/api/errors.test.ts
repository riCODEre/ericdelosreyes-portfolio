import { describe, expect, it } from "vitest"
import { AxiosError } from "axios"
import { describeApiError, errorStatus, isNotFound, isUnauthorized } from "@/lib/api/errors"
import { httpError, networkError } from "../../helpers/axios-stub"

const FALLBACK = "Could not save. Please try again."

describe("describeApiError", () => {
  it("returns the fallback for anything that is not an API error", () => {
    expect(describeApiError(new Error("boom"), FALLBACK)).toBe(FALLBACK)
    expect(describeApiError("boom", FALLBACK)).toBe(FALLBACK)
    expect(describeApiError(undefined, FALLBACK)).toBe(FALLBACK)
  })

  it("explains a network failure", () => {
    expect(describeApiError(networkError(), FALLBACK)).toBe(
      "Could not reach the server. Check your connection and try again.",
    )
  })

  it.each([AxiosError.ECONNABORTED, AxiosError.ETIMEDOUT])("explains a timeout (%s)", (code) => {
    expect(describeApiError(networkError(code), FALLBACK)).toBe(
      "The server took too long to respond. Refresh to check what was saved.",
    )
  })

  it("explains an expired session", () => {
    expect(describeApiError(httpError(401), FALLBACK)).toBe("Your session expired. Redirecting to login...")
  })

  it("explains a missing item", () => {
    expect(describeApiError(httpError(404), FALLBACK)).toBe("This item no longer exists. Refresh the page.")
  })

  it("names the first invalid field of a 422 and drops the 'body' prefix", () => {
    const error = httpError(422, {
      detail: [
        { loc: ["body", "year"], msg: "Input should be a valid integer" },
        { loc: ["body", "title"], msg: "Field required" },
      ],
    })
    expect(describeApiError(error, FALLBACK)).toBe("Invalid year: Input should be a valid integer")
  })

  it("joins nested 422 field paths", () => {
    const error = httpError(422, { detail: [{ loc: ["body", "skill", 2], msg: "String too long" }] })
    expect(describeApiError(error, FALLBACK)).toBe("Invalid skill.2: String too long")
  })

  it("handles a 422 issue with no location or message", () => {
    expect(describeApiError(httpError(422, { detail: [{}] }), FALLBACK)).toBe("Invalid field: check the value")
  })

  it("falls back to a general 422 message when there is no detail list", () => {
    expect(describeApiError(httpError(422, { detail: "bad" }), FALLBACK)).toBe(
      "Some fields are invalid. Check them and try again.",
    )
  })

  it.each([409, 500, 503])("shows the API's own readable detail for %i", (status) => {
    expect(describeApiError(httpError(status, { detail: "Sort order already taken" }), FALLBACK)).toBe(
      "Sort order already taken",
    )
  })

  it("ignores a blank detail", () => {
    expect(describeApiError(httpError(409, { detail: "   " }), FALLBACK)).toBe(FALLBACK)
  })

  it.each([500, 502, 503])("gives a generic server message for %i with no detail", (status) => {
    expect(describeApiError(httpError(status), FALLBACK)).toBe("Server error. Please try again in a moment.")
  })

  it("returns the fallback for other 4xx with no detail", () => {
    expect(describeApiError(httpError(400), FALLBACK)).toBe(FALLBACK)
    expect(describeApiError(httpError(403, "Forbidden"), FALLBACK)).toBe(FALLBACK)
  })
})

describe("status helpers", () => {
  it("reads the HTTP status, or undefined without a response", () => {
    expect(errorStatus(httpError(503))).toBe(503)
    expect(errorStatus(networkError())).toBeUndefined()
    expect(errorStatus(new Error("x"))).toBeUndefined()
  })

  it("recognises 401 and 404 only", () => {
    expect(isUnauthorized(httpError(401))).toBe(true)
    expect(isUnauthorized(httpError(403))).toBe(false)
    expect(isUnauthorized(networkError())).toBe(false)
    expect(isNotFound(httpError(404))).toBe(true)
    expect(isNotFound(httpError(410))).toBe(false)
    expect(isNotFound(new Error("404"))).toBe(false)
  })
})
