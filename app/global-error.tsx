"use client"

/**
 * Last-resort error boundary: it replaces the root layout when that layout
 * itself throws. Nothing from app/layout.tsx survives (no fonts, no theme
 * script, maybe no globals.css), so everything here is inline: the site's dark
 * tokens as literal colours and a system monospace stack. The home link is a
 * plain <a> on purpose: next/link would soft-navigate back into the tree that
 * just failed; a full document load is what is wanted here.
 */
import { useEffect } from "react"

const SURFACE = "#080a0c"
const INK = "rgba(255, 255, 255, 0.88)"
const MUTED = "#9ca3af"
const ACCENT = "#22d3ee"
const ACCENT_2 = "#fb7185"
const MONO = 'ui-monospace, "JetBrains Mono", SFMono-Regular, Menlo, Consolas, monospace'

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          padding: "6rem 1.25rem",
          boxSizing: "border-box",
          background: SURFACE,
          color: INK,
          fontFamily: MONO,
        }}
      >
        <main style={{ maxWidth: "42rem", margin: "0 auto", width: "100%" }}>
          <h1 style={{ margin: 0, fontSize: "clamp(2.25rem, 5vw, 3.75rem)", lineHeight: 1.1, fontWeight: 700, letterSpacing: "-0.025em" }}>
            <span style={{ color: ACCENT_2 }}>Error.</span> Site_Unavailable
          </h1>
          <p style={{ margin: "1.5rem 0 0", fontSize: "1.125rem", lineHeight: 1.6, color: MUTED }}>
            The site could not load. Try again, or reload the home page.
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem", marginTop: "2.5rem" }}>
            <button
              type="button"
              onClick={reset}
              style={{
                cursor: "pointer",
                border: "none",
                background: ACCENT,
                color: "#000",
                font: "inherit",
                textTransform: "uppercase",
                padding: "0.75rem 2rem",
              }}
            >
              Try_Again
            </button>
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- full reload on purpose, see above */}
            <a
              href="/"
              style={{
                border: `1px solid ${ACCENT_2}`,
                color: ACCENT_2,
                textDecoration: "none",
                textTransform: "uppercase",
                padding: "0.75rem 2rem",
              }}
            >
              Back_Home
            </a>
          </div>
          {error.digest ? (
            <p style={{ margin: "2rem 0 0", fontSize: "0.875rem", color: MUTED }}>
              Reference: <span style={{ color: INK }}>{error.digest}</span>
            </p>
          ) : null}
        </main>
      </body>
    </html>
  )
}
