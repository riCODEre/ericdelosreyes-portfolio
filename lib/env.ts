/**
 * Environment contract for the portfolio frontend.
 *
 * Every variable the app reads is listed here, with the rule it must pass.
 * `next.config.ts` calls `assertEnv()` when `next dev` or `next build` starts,
 * so a missing or malformed value stops the run with one clear message
 * instead of shipping a bundle that silently calls `undefined/hero/`.
 *
 * `NEXT_PUBLIC_*` values are inlined into the browser bundle at BUILD time,
 * so on Vercel they must be set for the build (Project Settings > Environment
 * Variables), not only at runtime. Each one is read with a literal
 * `process.env.NEXT_PUBLIC_X` so Next.js can inline it.
 *
 * Keep `.env.example` in step with this file.
 */

/** The live origins, used when a variable is optional and unset. */
export const PROD_SITE_URL = "https://ericdelosreyes.com"
export const PROD_BACKEND_URL = "https://api.ericdelosreyes.com/api/v1"

export type EnvValues = {
  /** Backend API base including /api/v1, no trailing slash. */
  backendUrl: string
  /** Public site origin, no trailing slash. */
  siteUrl: string
  /** Sentry DSN, or null when Sentry is off (the default). */
  sentryDsn: string | null
}

export type EnvSource = {
  NEXT_PUBLIC_BACKEND_URL?: string
  NEXT_PUBLIC_SITE_URL?: string
  NEXT_PUBLIC_SENTRY_DSN?: string
}

/** The raw values, read literally so Next.js inlines them into client code. */
export function readEnvSource(): EnvSource {
  return {
    NEXT_PUBLIC_BACKEND_URL: process.env.NEXT_PUBLIC_BACKEND_URL,
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
    NEXT_PUBLIC_SENTRY_DSN: process.env.NEXT_PUBLIC_SENTRY_DSN,
  }
}

function isLocalHost(hostname: string): boolean {
  return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "[::1]"
}

function parseHttpUrl(raw: string): URL | null {
  try {
    const url = new URL(raw)
    return url.protocol === "http:" || url.protocol === "https:" ? url : null
  } catch {
    return null
  }
}

/**
 * Checks every variable and returns the problems found, one plain sentence
 * each. An empty list means the environment is valid.
 */
export function validateEnv(source: EnvSource, { production }: { production: boolean }): string[] {
  const problems: string[] = []

  const backend = source.NEXT_PUBLIC_BACKEND_URL?.trim()
  if (!backend) {
    problems.push(
      `NEXT_PUBLIC_BACKEND_URL is not set. Set it to the API base including /api/v1, e.g. NEXT_PUBLIC_BACKEND_URL=${PROD_BACKEND_URL} (in .env.local locally, in Vercel Project Settings for deploys).`,
    )
  } else {
    const url = parseHttpUrl(backend)
    if (!url) {
      problems.push(`NEXT_PUBLIC_BACKEND_URL must be a full http(s) URL, got "${backend}".`)
    } else {
      if (!url.pathname.replace(/\/$/, "").endsWith("/api/v1")) {
        problems.push(`NEXT_PUBLIC_BACKEND_URL must end with /api/v1, got "${backend}".`)
      }
      if (production && url.protocol !== "https:" && !isLocalHost(url.hostname)) {
        problems.push(`NEXT_PUBLIC_BACKEND_URL must use https:// in a production build, got "${backend}".`)
      }
    }
  }

  const site = source.NEXT_PUBLIC_SITE_URL?.trim()
  if (site) {
    const url = parseHttpUrl(site)
    if (!url) {
      problems.push(`NEXT_PUBLIC_SITE_URL must be a full http(s) URL, got "${site}". Leave it unset to use ${PROD_SITE_URL}.`)
    } else if (url.pathname !== "/" || url.search || url.hash) {
      problems.push(`NEXT_PUBLIC_SITE_URL must be an origin only (no path), got "${site}".`)
    }
  }

  // Optional: unset keeps Sentry completely off. A DSN looks like
  // https://<public key>@o<org>.ingest.sentry.io/<project id>.
  const dsn = source.NEXT_PUBLIC_SENTRY_DSN
  if (dsn !== undefined && dsn.trim() !== "") {
    const url = parseHttpUrl(dsn.trim())
    if (!url || dsn !== dsn.trim()) {
      problems.push(`NEXT_PUBLIC_SENTRY_DSN must be a full http(s) URL with no spaces, got "${dsn}". Leave it unset to keep Sentry off.`)
    } else if (!url.username || !/^\/\d+$/.test(url.pathname)) {
      problems.push(
        `NEXT_PUBLIC_SENTRY_DSN must be the DSN from Sentry (Project Settings > Client Keys), shaped like https://<key>@o0.ingest.sentry.io/<project id>, got "${dsn}".`,
      )
    }
  }

  return problems
}

/** Throws one error listing every problem. Called by next.config.ts on dev and build. */
export function assertEnv({ production }: { production: boolean }): void {
  const problems = validateEnv(readEnvSource(), { production })
  if (problems.length > 0) {
    throw new Error(
      `Invalid environment for the portfolio frontend:\n${problems.map((p) => `  - ${p}`).join("\n")}\nSee .env.example.`,
    )
  }
}

/** The values with fallbacks applied. Validation is `assertEnv`'s job, not this one's. */
export function resolveEnv(source: EnvSource = readEnvSource()): EnvValues {
  return {
    backendUrl: (source.NEXT_PUBLIC_BACKEND_URL?.trim() || PROD_BACKEND_URL).replace(/\/$/, ""),
    siteUrl: (source.NEXT_PUBLIC_SITE_URL?.trim() || PROD_SITE_URL).replace(/\/$/, ""),
    sentryDsn: source.NEXT_PUBLIC_SENTRY_DSN?.trim() || null,
  }
}

export const env: EnvValues = resolveEnv()
