// Sentry in the edge runtime (the proxy in proxy.ts). Unrelated to where
// Vercel hosts the site; it is also needed locally.
// https://docs.sentry.io/platforms/javascript/guides/nextjs/
//
// OFF unless NEXT_PUBLIC_SENTRY_DSN is set. Shared options and PII scrubbing:
// lib/sentry.ts.

import * as Sentry from "@sentry/nextjs"
import { SENTRY_COMMON_OPTIONS } from "./lib/sentry"

const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN

if (dsn) {
  Sentry.init({ ...SENTRY_COMMON_OPTIONS, dsn })
}
