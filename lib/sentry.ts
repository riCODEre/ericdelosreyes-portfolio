import type { Event } from "@sentry/nextjs"

/**
 * Shared Sentry settings for the browser (instrumentation-client.ts), the
 * Node.js server (sentry.server.config.ts) and the edge runtime
 * (sentry.edge.config.ts).
 *
 * Sentry is OFF unless NEXT_PUBLIC_SENTRY_DSN is set: each init file only calls
 * `Sentry.init` when the DSN is present, so with no DSN the SDK never starts
 * and sends nothing.
 *
 * Privacy: the admin signs in with an httpOnly `access_token` cookie, so an
 * error report must never carry cookies, auth headers or the visitor's IP.
 * `sendDefaultPii: false` keeps the SDK from collecting them, and
 * `scrubEvent` strips them again from every event before it leaves.
 */

/** Request headers that can carry a session or a credential. */
const SENSITIVE_HEADERS = new Set(["cookie", "set-cookie", "authorization", "proxy-authorization", "x-api-key"])

/** Removes cookies, credential headers, query strings and user identity from an event. */
export function scrubEvent<T extends Event>(event: T): T {
  const request = event.request
  if (request) {
    delete request.cookies
    delete request.query_string
    if (request.headers) {
      for (const name of Object.keys(request.headers)) {
        if (SENSITIVE_HEADERS.has(name.toLowerCase())) delete request.headers[name]
      }
    }
    if (request.url) request.url = request.url.split("?")[0]
  }
  if (event.user) {
    // Keep only an opaque id if one was ever set; never an email, name or IP.
    event.user = event.user.id === undefined ? undefined : { id: event.user.id }
  }
  return event
}

/** Init options common to every runtime. Spread into each `Sentry.init` call. */
export const SENTRY_COMMON_OPTIONS = {
  // Preview and production deploys report separately when Vercel exposes it.
  environment: process.env.NEXT_PUBLIC_VERCEL_ENV || undefined,
  // A sample of page loads and requests is traced; every error is still sent.
  tracesSampleRate: 0.1,
  sendDefaultPii: false,
  beforeSend: scrubEvent,
  beforeSendTransaction: scrubEvent,
} as const
