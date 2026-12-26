import { beforeEach, describe, expect, it } from "vitest"
import { act, renderHook } from "@testing-library/react"
import { useActiveSection, usePrefersReducedMotion } from "@/app/components/hooks"
import { installIntersectionObserver, installMatchMedia } from "../../helpers/browser"

const REDUCED = "(prefers-reduced-motion: reduce)"

describe("usePrefersReducedMotion", () => {
  it("reads the OS setting and follows changes", () => {
    const media = installMatchMedia({ [REDUCED]: false })
    const { result } = renderHook(() => usePrefersReducedMotion())
    expect(result.current).toBe(false)

    act(() => media.set(REDUCED, true))
    expect(result.current).toBe(true)
  })

  it("stops listening on unmount", () => {
    const media = installMatchMedia({ [REDUCED]: true })
    const { unmount } = renderHook(() => usePrefersReducedMotion())
    expect(media.listenerCount(REDUCED)).toBe(1)
    unmount()
    expect(media.listenerCount(REDUCED)).toBe(0)
  })
})

describe("useActiveSection", () => {
  beforeEach(() => {
    document.body.innerHTML = ["about", "experience", "projects"].map((id) => `<section id="${id}"></section>`).join("")
  })

  it("starts with no active section and observes every listed section", () => {
    const io = installIntersectionObserver()
    const { result } = renderHook(() => useActiveSection(["about", "experience", "projects"]))
    expect(result.current).toBeNull()
    expect(io.observers[0].observed.map((element) => element.id)).toEqual(["about", "experience", "projects"])
  })

  it("highlights the topmost section inside the band, in page order", () => {
    const io = installIntersectionObserver()
    const { result } = renderHook(() => useActiveSection(["about", "experience", "projects"]))

    act(() => io.report({ projects: true }))
    expect(result.current).toBe("projects")

    act(() => io.report({ experience: true }))
    expect(result.current).toBe("experience")

    act(() => io.report({ experience: false }))
    expect(result.current).toBe("projects")

    act(() => io.report({ projects: false }))
    expect(result.current).toBeNull()
  })

  it("skips ids that are not on the page", () => {
    const io = installIntersectionObserver()
    renderHook(() => useActiveSection(["about", "missing"]))
    expect(io.observers[0].observed.map((element) => element.id)).toEqual(["about"])
  })

  it("re-observes only when the list of ids changes, and disconnects on unmount", () => {
    const io = installIntersectionObserver()
    const { rerender, unmount } = renderHook(({ ids }) => useActiveSection(ids), {
      initialProps: { ids: ["about", "experience"] },
    })
    rerender({ ids: ["about", "experience"] })
    expect(io.observers).toHaveLength(1)

    rerender({ ids: ["about"] })
    expect(io.observers).toHaveLength(2)
    expect(io.observers[0].disconnected).toBe(true)

    unmount()
    expect(io.observers[1].disconnected).toBe(true)
  })
})
