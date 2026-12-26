import type { Metadata } from "next"
import Link from "next/link"

// Next.js adds its own noindex to 404s; this overrides the root layout's
// "index, follow" so the page never carries a conflicting robots signal.
export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: true },
}

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"

/** 404 in the site's terminal style: numbered mono heading, one line, the way back. */
export default function NotFound() {
  return (
    <main className="min-h-screen bg-surface text-ink flex items-center px-5 lg:px-20 py-24">
      <div className="max-w-2xl">
        <h1 className="font-mono font-bold text-4xl lg:text-6xl tracking-tight">
          <span className="text-accent">404.</span> Page_Not_Found
        </h1>
        <p className="mt-6 text-lg lg:text-xl leading-relaxed text-muted text-pretty">
          This page does not exist. Check the address, or go back to the home page.
        </p>
        <div className="mt-10 flex flex-wrap gap-4">
          <Link href="/" className={`btn-primary inline-flex items-center px-8 py-3 font-mono uppercase text-black ${FOCUS}`}>
            Back_Home
          </Link>
          <Link
            href="/#contact"
            className={`btn-secondary-outline inline-flex items-center px-8 py-3 font-mono uppercase text-accent-2 ${FOCUS}`}
          >
            Contact_Me
          </Link>
        </div>
      </div>
    </main>
  )
}
