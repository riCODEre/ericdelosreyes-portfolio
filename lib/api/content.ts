import type { Cert, Hero, Project, Recommendation, Skill, WorkExp } from "@/lib/types/content"
import {
  BACKEND_URL,
  ENDPOINTS,
  MAX_RETRIES,
  REQUEST_TIMEOUT_MS,
  delay,
  isRetryableStatus,
  retryDelay,
} from "./config"

/**
 * Public content, read on the server (the home page is rendered there and cached).
 * Each section loads on its own and resolves to `null` when it fails after its
 * retries, so one slow or broken endpoint only hides its own section.
 */

/** Keep equal to `revalidate` in app/page.tsx (segment config must be a literal there). */
export const CONTENT_REVALIDATE_SECONDS = 300

class ContentError extends Error {}

function describeFailure(error: unknown): string {
  if (error instanceof Error) return error.name === "TimeoutError" ? "timed out" : error.message
  return "unknown error"
}

/** GET with the same timeout and retry rules as the browser client. */
async function getJson(path: string): Promise<unknown> {
  for (let attempt = 0; ; attempt++) {
    try {
      const response = await fetch(`${BACKEND_URL}${path}`, {
        headers: { Accept: "application/json" },
        next: { revalidate: CONTENT_REVALIDATE_SECONDS },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      })
      if (response.ok) return await response.json()
      if (!isRetryableStatus(response.status) || attempt >= MAX_RETRIES) {
        throw new ContentError(`HTTP ${response.status}`)
      }
    } catch (error) {
      if (error instanceof ContentError || attempt >= MAX_RETRIES) {
        throw error instanceof ContentError ? error : new ContentError(describeFailure(error))
      }
    }
    await delay(retryDelay(attempt + 1))
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

const HERO_TEXT_FIELDS = [
  "greeting",
  "subtitle",
  "description",
  "expStart",
  "email",
  "profile",
  "imageBG",
  "about",
] as const satisfies readonly (keyof Hero)[]

const EMPTY_HERO_TEXT = Object.fromEntries(HERO_TEXT_FIELDS.map((key) => [key, ""])) as Omit<Hero, "id">

/** Missing or non-text fields become "" so the page never renders `null`. */
export function parseHero(data: unknown): Hero {
  if (!isRecord(data)) throw new ContentError("unexpected hero response")
  const hero: Hero = { id: typeof data.id === "number" ? data.id : 0, ...EMPTY_HERO_TEXT }
  for (const key of HERO_TEXT_FIELDS) {
    const value = data[key]
    if (typeof value === "string") hero[key] = value
  }
  return hero
}

/**
 * Keeps only object rows and makes sure the listed fields are string arrays,
 * so one malformed row can't break a `.map()` in the page.
 */
export function parseList<T>(data: unknown, arrayFields: (keyof T & string)[] = []): T[] {
  if (!Array.isArray(data)) throw new ContentError("unexpected list response")
  return data.filter(isRecord).map((row) => {
    const fixed: Record<string, unknown> = { ...row }
    for (const field of arrayFields) {
      const value = row[field]
      fixed[field] = Array.isArray(value) ? value.filter((item) => typeof item === "string") : []
    }
    return fixed as T
  })
}

/**
 * Orders rows by `sortOrder`, lowest first. The sort is stable, so rows with
 * the same or no `sortOrder` keep the API's order (older API versions send
 * none, and their order is left exactly as it was).
 */
export function bySortOrder<T extends object>(rows: T[]): T[] {
  const rank = (row: T) => {
    const value = (row as { sortOrder?: unknown }).sortOrder
    return typeof value === "number" && Number.isFinite(value) ? value : Infinity
  }
  return [...rows].sort((a, b) => {
    const ra = rank(a)
    const rb = rank(b)
    return ra === rb ? 0 : ra < rb ? -1 : 1
  })
}

async function section<T>(name: string, path: string, parse: (data: unknown) => T): Promise<T | null> {
  try {
    return parse(await getJson(path))
  } catch (error) {
    console.warn(`[portfolio] ${name} could not be loaded (${describeFailure(error)}); section hidden.`)
    return null
  }
}

export type PortfolioContent = {
  hero: Hero | null
  experience: WorkExp[] | null
  skills: Skill[] | null
  projects: Project[] | null
  certifications: Cert[] | null
  recommendations: Recommendation[] | null
}

export const getHero = () => section("hero", ENDPOINTS.hero, parseHero)
export const getExperience = () =>
  section("experience", ENDPOINTS.experience, (data) => parseList<WorkExp>(data, ["desc", "skill"]))
export const getSkills = () =>
  section("skills", ENDPOINTS.skills, (data) => bySortOrder(parseList<Skill>(data, ["skillSet"])))
export const getProjects = () => section("projects", ENDPOINTS.projects, (data) => parseList<Project>(data, ["skill"]))
export const getCertifications = () =>
  section("certifications", ENDPOINTS.certifications, (data) => parseList<Cert>(data))
export const getRecommendations = () =>
  section("recommendations", ENDPOINTS.recommendations, (data) => parseList<Recommendation>(data))

/**
 * Everything the home page shows, fetched in parallel.
 *
 * If every section fails while the live site is regenerating, this throws on
 * purpose: Next.js then keeps serving the last good page instead of caching an
 * empty one. During `next build` it never throws, so a backend outage cannot
 * block a deploy (the page then builds with only the always-on parts).
 */
export async function getPortfolioContent(): Promise<PortfolioContent> {
  const [hero, experience, skills, projects, certifications, recommendations] = await Promise.all([
    getHero(),
    getExperience(),
    getSkills(),
    getProjects(),
    getCertifications(),
    getRecommendations(),
  ])
  const content = { hero, experience, skills, projects, certifications, recommendations }

  const allFailed = Object.values(content).every((value) => value === null)
  const regenerating = process.env.NODE_ENV === "production" && process.env.NEXT_PHASE !== "phase-production-build"
  if (allFailed && regenerating) {
    throw new Error("Portfolio API unreachable: keeping the previously generated page.")
  }
  return content
}
