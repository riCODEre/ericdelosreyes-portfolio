import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { formatExperience } from "@/app/components/HeroSection"

describe("formatExperience", () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date("2026-06-15T00:00:00Z"))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it("rounds whole years down and adds a plus", () => {
    expect(formatExperience("2019-06-01")).toBe("7+")
    expect(formatExperience("2023-06-16")).toBe("2+")
  })

  it("says <1 in the first year", () => {
    expect(formatExperience("2026-01-01")).toBe("<1")
  })

  it.each(["", "not a date"])("falls back to 0+ for a missing or invalid date (%j)", (value) => {
    expect(formatExperience(value)).toBe("0+")
  })
})
