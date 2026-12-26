import { withSentryConfig, type SentryBuildOptions } from "@sentry/nextjs/config"
import type { NextConfig } from "next"
import { PHASE_DEVELOPMENT_SERVER, PHASE_PRODUCTION_BUILD } from "next/constants"
import { assertEnv, resolveEnv } from "./lib/env"
import { PRIVATE_PATHS } from "./lib/site"

/** The backend's origin (scheme + host + port), for the CSP connect-src. */
function backendOrigin(): string {
  return new URL(resolveEnv().backendUrl).origin
}

/**
 * The Sentry ingest origin from NEXT_PUBLIC_SENTRY_DSN (for example
 * https://o0.ingest.sentry.io), or null when Sentry is off. The browser SDK
 * posts error reports there, so it must be in the CSP connect-src.
 */
function sentryOrigin(): string | null {
  const dsn = resolveEnv().sentryDsn
  if (!dsn) return null
  try {
    return new URL(dsn).origin
  } catch {
    return null
  }
}

/**
 * Content-Security-Policy allowlist, derived from what the app actually loads:
 *  - the portfolio API (NEXT_PUBLIC_BACKEND_URL), called from the browser by
 *    the /fixer admin and any client-side section loads;
 *  - Cloudinary images (res.cloudinary.com), which the CMS stores as URLs;
 *  - the landing page's daisyUI stylesheet (cdn.jsdelivr.net) and Font Awesome
 *    stylesheet and icon fonts (cdnjs.cloudflare.com);
 *  - Vercel Web Analytics and Speed Insights. On Vercel both load and report
 *    same-origin under /_vercel/*; va.vercel-scripts.com is their debug and
 *    fallback script host;
 *  - Sentry's ingest host, taken from NEXT_PUBLIC_SENTRY_DSN, only when a DSN
 *    is set (see sentryOrigin).
 *
 * Enforced, not Report-Only: the site loads no third-party scripts, so the list
 * is complete. `'unsafe-inline'` covers Next.js's inline bootstrap scripts and
 * the theme script in app/layout.tsx; moving to nonces would make every page
 * dynamic, which this static site does not need.
 */
function contentSecurityPolicy(): string {
  const sentry = sentryOrigin()
  const sentryConnectSrc = sentry ? [sentry] : []
  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    "base-uri": ["'self'"],
    "object-src": ["'none'"],
    "frame-ancestors": ["'none'"],
    "form-action": ["'self'"],
    "script-src": ["'self'", "'unsafe-inline'", "https://va.vercel-scripts.com"],
    // The landing page loads daisyUI (jsDelivr) and Font Awesome (cdnjs).
    "style-src": ["'self'", "'unsafe-inline'", "https://cdn.jsdelivr.net", "https://cdnjs.cloudflare.com"],
    "img-src": ["'self'", "data:", "blob:", "https://res.cloudinary.com"],
    "font-src": ["'self'", "data:", "https://cdnjs.cloudflare.com"],
    "media-src": ["'self'", "https://res.cloudinary.com"],
    "connect-src": [
      "'self'",
      backendOrigin(),
      "https://va.vercel-scripts.com",
      "https://vitals.vercel-insights.com",
      ...sentryConnectSrc,
    ],
    "frame-src": ["'none'"],
    "worker-src": ["'self'", "blob:"],
    "manifest-src": ["'self'"],
  }
  return Object.entries(directives)
    .map(([name, values]) => `${name} ${values.join(" ")}`)
    .join("; ")
}

/** Sent on every response of a production build. */
function securityHeaders() {
  return [
    { key: "Content-Security-Policy", value: contentSecurityPolicy() },
    { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    {
      key: "Permissions-Policy",
      value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()",
    },
    { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  ]
}

/**
 * Build-time Sentry options (source maps, releases). Only used when
 * NEXT_PUBLIC_SENTRY_DSN is set. Source maps are uploaded and a release is
 * created only when SENTRY_AUTH_TOKEN (plus SENTRY_ORG and SENTRY_PROJECT) is
 * also set; without a token the build makes no call to Sentry at all.
 */
function sentryBuildOptions(): SentryBuildOptions {
  const authToken = process.env.SENTRY_AUTH_TOKEN?.trim() || undefined
  const upload = Boolean(authToken)
  return {
    org: process.env.SENTRY_ORG?.trim() || undefined,
    project: process.env.SENTRY_PROJECT?.trim() || undefined,
    authToken,
    // Only print upload logs in CI.
    silent: !process.env.CI,
    // No usage data from the build plugin to Sentry.
    telemetry: false,
    // Upload a larger set of source maps for clearer stack traces.
    widenClientFileUpload: true,
    sourcemaps: { disable: !upload },
    release: { create: upload },
    // A failed upload warns instead of failing the deploy.
    errorHandler: (error) => {
      console.warn(`[sentry] source map upload failed: ${error.message}`)
    },
    webpack: { treeshake: { removeDebugLogging: true } },
  }
}

const NOINDEX = "noindex, nofollow, noarchive, nosnippet, noimageindex"

export default function config(phase: string): NextConfig {
  // Fail fast with one clear message when `next dev` or `next build` starts.
  // Skipped for `next start`: NEXT_PUBLIC_* values were inlined at build time.
  if (phase === PHASE_DEVELOPMENT_SERVER || phase === PHASE_PRODUCTION_BUILD) {
    assertEnv({ production: phase === PHASE_PRODUCTION_BUILD })
  }

  const nextConfig: NextConfig = {
    /**
     * `next build` and `next dev` both own `.next/`, so a verification build
     * run against a live dev server corrupts its state. Build into a scratch
     * directory instead of stopping the dev server:
     *   NEXT_DIST_DIR=.next-verify npm run build
     * Unset (dev, CI, Vercel), this stays on the default `.next`.
     */
    distDir: process.env.NEXT_DIST_DIR || ".next",
    // Strip the framework-fingerprinting `X-Powered-By` header.
    poweredByHeader: false,
    images: {
      // The CMS stores every image as a Cloudinary URL.
      remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com", pathname: "/**" }],
      // Cloudinary URLs carry a version segment (/v1773845859/), so a changed
      // image gets a new URL: cache optimised copies for 30 days.
      minimumCacheTTL: 60 * 60 * 24 * 30,
    },
    async headers() {
      const noindex = PRIVATE_PATHS.flatMap((path) => [
        { source: path, headers: [{ key: "X-Robots-Tag", value: NOINDEX }] },
        { source: `${path}/:path*`, headers: [{ key: "X-Robots-Tag", value: NOINDEX }] },
      ])
      // Security headers only on built deployments: `next dev` needs eval and
      // HMR websockets, which the CSP would block.
      if (process.env.NODE_ENV !== "production") return noindex

      return [
        { source: "/:path*", headers: securityHeaders() },
        ...noindex,
        // Public files are not content-hashed, so cache them for a day and
        // revalidate in the background; the resume changes more often.
        {
          source: "/images/:path*",
          headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
        },
        {
          source: "/icons/:path*",
          headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
        },
        {
          source: "/files/:path*",
          headers: [{ key: "Cache-Control", value: "public, max-age=3600, stale-while-revalidate=86400" }],
        },
      ]
    },
  }

  // Sentry stays completely off (no wrapper, no build plugin) without a DSN.
  return resolveEnv().sentryDsn ? withSentryConfig(nextConfig, sentryBuildOptions()) : nextConfig
}
