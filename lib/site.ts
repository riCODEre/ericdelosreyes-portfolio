/**
 * Site-wide SEO constants: the canonical origin and the identity used by the
 * metadata, robots.txt, sitemap.xml, the share image and the JSON-LD graph.
 *
 * `NEXT_PUBLIC_SITE_URL` overrides the origin (see .env.example). It is read
 * at build time; unset, every absolute URL points at the live domain, so a
 * production build can never emit localhost URLs.
 */
import { env } from "./env"

export const siteUrl = env.siteUrl

export const SITE_NAME = "Eric Delos Reyes"
export const SITE_TITLE = "Eric Delos Reyes | Software Engineer"
export const SITE_DESCRIPTION =
  "Eric Delos Reyes is a full-stack software engineer in Taguig City, Philippines. See his work experience, projects, skills and certifications, and get in touch."
export const SITE_LOCALE = "en_US"

/** Stable facts only: anything the owner edits in /fixer stays out of here. */
export const PERSON = {
  name: "Eric Delos Reyes",
  givenName: "Eric",
  familyName: "Delos Reyes",
  jobTitle: "Software Engineer",
  /** Single source: SOCIAL_LINKS in app/components/constants.ts is built from this. */
  sameAs: ["https://github.com/riCODEre", "https://www.linkedin.com/in/ericcode"],
} as const

/** Paths crawlers must never index. Used by robots.ts and the X-Robots-Tag header. */
export const PRIVATE_PATHS = ["/fixer"] as const

export function absoluteUrl(path: string = "/"): string {
  if (/^https?:\/\//i.test(path)) return path
  return `${siteUrl}${path.startsWith("/") ? path : `/${path}`}`
}
