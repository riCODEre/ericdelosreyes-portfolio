"use client"

/**
 * Route-level error boundary. Next.js renders this in place of the segment
 * that threw and keeps the root layout (fonts, theme) alive.
 *
 * `error.message` is never shown: in production it can carry a stack frame or
 * a backend URL. The visitor gets plain words and the `digest` (a safe hash)
 * as a reference; the full error goes to the console, where Vercel's logs and
 * browser devtools pick it up.
 */
import { useEffect } from "react"

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"

export default function RouteError({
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
    <main className="min-h-screen bg-surface text-ink flex items-center px-5 lg:px-20 py-24">
      <div className="max-w-2xl">
        <h1 className="font-mono font-bold text-4xl lg:text-6xl tracking-tight">
          <span className="text-accent-2">Error.</span> Page_Failed
        </h1>
        <p className="mt-6 text-lg lg:text-xl leading-relaxed text-muted text-pretty">
          Something broke while loading this page. Try again, or go back to the home page.
        </p>
        <div className="mt-10 flex flex-wrap gap-4">
          <button
            type="button"
            onClick={reset}
            className={`btn-primary inline-flex items-center px-8 py-3 font-mono uppercase text-black ${FOCUS}`}
          >
            Try_Again
          </button>
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- a full page load, so the admin's styles never carry over onto the landing page */}
          <a
            href="/"
            className={`btn-secondary-outline inline-flex items-center px-8 py-3 font-mono uppercase text-accent-2 ${FOCUS}`}
          >
            Back_Home
          </a>
        </div>
        {error.digest && (
          <p className="mt-8 font-mono text-sm text-muted">
            Reference: <span className="text-ink">{error.digest}</span>
          </p>
        )}
      </div>
    </main>
  )
}
