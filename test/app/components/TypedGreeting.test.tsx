import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { act, render, screen } from "@testing-library/react"
import TypedGreeting from "@/app/components/TypedGreeting"
import { installMatchMedia } from "../../helpers/browser"

const REDUCED = "(prefers-reduced-motion: reduce)"

/** The visible (typed) part of the heading, without the caret. */
function typedText(): string {
  const [typed] = screen.getByRole("heading", { level: 1 }).querySelectorAll('[aria-hidden="true"]')
  return typed.textContent ?? ""
}

describe("TypedGreeting", () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it("always gives the full greeting to screen readers as the h1 name", () => {
    installMatchMedia({ [REDUCED]: false })
    render(<TypedGreeting text="hi there" />)
    expect(screen.getByRole("heading", { level: 1, name: "hi there" })).toBeInTheDocument()
  })

  it("types the greeting one letter at a time", () => {
    installMatchMedia({ [REDUCED]: false })
    render(<TypedGreeting text="hey" />)
    expect(typedText()).toBe("")

    act(() => vi.advanceTimersByTime(110))
    expect(typedText()).toBe("h")
    act(() => vi.advanceTimersByTime(220))
    expect(typedText()).toBe("hey")
    act(() => vi.advanceTimersByTime(1_000))
    expect(typedText()).toBe("hey")
  })

  it("shows the whole greeting at once with reduced motion", () => {
    installMatchMedia({ [REDUCED]: true })
    render(<TypedGreeting text="hello" />)
    expect(typedText()).toBe("hello")
  })
})
