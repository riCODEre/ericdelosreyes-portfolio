import * as Sentry from "@sentry/nextjs"

/**
 * Server-side Sentry bootstrap (Next.js instrumentation hook). Each runtime
 * loads its own config; both stay idle when NEXT_PUBLIC_SENTRY_DSN is unset.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    await import("./sentry.server.config")
  }

  if (process.env.NEXT_RUNTIME === "edge") {
    await import("./sentry.edge.config")
  }
}

/** Reports errors thrown while rendering or in the proxy. A no-op when Sentry is off. */
export const onRequestError = Sentry.captureRequestError
