import { describe, expect, it } from "vitest"
import { isValidEmail, isValidUrl } from "@/app/fixer/lib/validation"

describe("isValidUrl", () => {
  it("allows an empty value (the caller decides if the field is required)", () => {
    expect(isValidUrl("")).toBe(true)
    expect(isValidUrl("   ")).toBe(true)
  })

  it.each(["https://example.com", "http://example.com/path?q=1", "  https://res.cloudinary.com/x/y.png  "])(
    "accepts a full web link (%j)",
    (value) => {
      expect(isValidUrl(value)).toBe(true)
    },
  )

  it.each(["example.com", "https://localhost", "ftp://example.com", "javascript:alert(1)", "https://exa mple.com"])(
    "rejects %j",
    (value) => {
      expect(isValidUrl(value)).toBe(false)
    },
  )
})

describe("isValidEmail", () => {
  it.each(["owner@example.com", "  first.last+tag@sub.example.ph  "])("accepts %j", (value) => {
    expect(isValidEmail(value)).toBe(true)
  })

  it.each(["", "owner", "owner@", "owner@example", "@example.com", "a b@example.com"])("rejects %j", (value) => {
    expect(isValidEmail(value)).toBe(false)
  })
})
