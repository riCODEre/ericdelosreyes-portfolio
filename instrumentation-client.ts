// Sentry in the browser.
// https://docs.sentry.io/platforms/javascript/guides/nextjs/
//
// OFF unless NEXT_PUBLIC_SENTRY_DSN was set for the build: the value is
// inlined at build time, so with no DSN the branch below is removed, the
// Sentry SDK is not shipped to the browser and the page makes no request to
// Sentry. With a DSN, the SDK loads in its own chunk right after the page
// starts. Shared options and PII scrubbing: lib/sentry.ts.

import { SENTRY_COMMON_OPTIONS } from "./lib/sentry"

type TransitionHook = (href: string, navigationType: string) => void

let captureTransition: TransitionHook | undefined

// Read literally so Next.js inlines it (lib/env.ts validates it).
const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN

if (dsn) {
  void import("@sentry/nextjs").then((Sentry) => {
    Sentry.init({ ...SENTRY_COMMON_OPTIONS, dsn })
    captureTransition = Sentry.captureRouterTransitionStart
  })
}

/** Lets Sentry time client-side navigations. A no-op when Sentry is off. */
export function onRouterTransitionStart(href: string, navigationType: string) {
  captureTransition?.(href, navigationType)
}
