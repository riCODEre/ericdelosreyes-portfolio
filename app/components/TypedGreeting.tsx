'use client'
import { useEffect, useState } from "react"
import { usePrefersReducedMotion } from "./hooks"

const TYPE_INTERVAL_MS = 110

/**
 * Types the greeting one letter at a time; shows it whole when reduced motion is on.
 * The full text is always in the HTML (screen readers and search engines read it).
 */
export default function TypedGreeting({ text }: { text: string }) {
  const reducedMotion = usePrefersReducedMotion()
  const [count, setCount] = useState(0)

  useEffect(() => {
    if (reducedMotion) return
    const timer = window.setInterval(() => {
      setCount((current) => {
        if (current >= text.length) {
          window.clearInterval(timer)
          return current
        }
        return current + 1
      })
    }, TYPE_INTERVAL_MS)
    return () => window.clearInterval(timer)
  }, [text, reducedMotion])

  const shown = reducedMotion ? text : text.slice(0, count)

  return (
    <h1 className="font-mono font-extrabold tracking-tight text-ink text-5xl lg:text-7xl leading-tight">
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">{shown}</span>
      <span aria-hidden="true" className="text-accent motion-safe:animate-pulse">|</span>
    </h1>
  )
}
