'use client'
import { useEffect, useState, useSyncExternalStore } from "react"

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)"

function subscribeReducedMotion(listener: () => void) {
  const query = window.matchMedia(REDUCED_MOTION_QUERY)
  query.addEventListener("change", listener)
  return () => query.removeEventListener("change", listener)
}

/** True when the visitor asked the OS for less motion. Server render assumes motion is fine. */
export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia(REDUCED_MOTION_QUERY).matches,
    () => false,
  )
}

/**
 * Returns the id of the section currently under the sticky header, for nav highlighting.
 * `ids` must be stable between renders (memoise or join them) to avoid re-observing.
 */
export function useActiveSection(ids: string[]): string | null {
  const [active, setActive] = useState<string | null>(null)
  const key = ids.join(",")

  useEffect(() => {
    const sectionIds = key ? key.split(",") : []
    const visible = new Map<string, number>()

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.set(entry.target.id, entry.intersectionRatio)
          else visible.delete(entry.target.id)
        }
        // Topmost section inside the band wins, so the highlight follows reading order.
        const current = sectionIds.find((id) => visible.has(id)) ?? null
        setActive(current)
      },
      // A band from just under the header to 45% down the viewport.
      { rootMargin: "-80px 0px -55% 0px", threshold: [0, 0.01] },
    )

    for (const id of sectionIds) {
      const element = document.getElementById(id)
      if (element) observer.observe(element)
    }
    return () => observer.disconnect()
  }, [key])

  return active
}
