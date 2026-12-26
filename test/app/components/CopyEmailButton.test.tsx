import { describe, expect, it, vi } from "vitest"
import { act, fireEvent, render, screen } from "@testing-library/react"
import CopyEmailButton from "@/app/components/CopyEmailButton"

function stubClipboard(writeText: (text: string) => Promise<void>) {
  const spy = vi.fn(writeText)
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: spy } })
  return spy
}

describe("CopyEmailButton", () => {
  it("copies the address, confirms it, then resets after two seconds", async () => {
    vi.useFakeTimers()
    const writeText = stubClipboard(async () => {})
    render(<CopyEmailButton email="owner@example.com" />)

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Copy email" }))
    })
    expect(writeText).toHaveBeenCalledWith("owner@example.com")
    expect(screen.getByRole("button", { name: "Copied" })).toBeInTheDocument()
    expect(screen.getByRole("status")).toHaveTextContent("Email address copied")

    act(() => vi.advanceTimersByTime(2_000))
    expect(screen.getByRole("button", { name: "Copy email" })).toBeInTheDocument()
    expect(screen.getByRole("status")).toHaveTextContent("")
    vi.useRealTimers()
  })

  it("stays quiet when the clipboard is blocked", async () => {
    stubClipboard(async () => {
      throw new Error("denied")
    })
    render(<CopyEmailButton email="owner@example.com" />)

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Copy email" }))
    })
    expect(screen.getByRole("button", { name: "Copy email" })).toBeInTheDocument()
    expect(screen.getByRole("status")).toHaveTextContent("")
  })
})
