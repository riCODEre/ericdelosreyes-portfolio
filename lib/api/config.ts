/**
 * Where the portfolio API lives and what it serves. Every path the frontend
 * calls is named here, so no component ever types an endpoint string.
 */

import { env } from "@/lib/env"

/**
 * API base, e.g. https://api.ericdelosreyes.com/api/v1 (no trailing slash).
 * From NEXT_PUBLIC_BACKEND_URL; lib/env.ts validates it when dev or build starts.
 */
export const BACKEND_URL = env.backendUrl

/** Collection paths keep the trailing slash the API expects; an item is `${path}${id}`. */
export const ENDPOINTS = {
  hero: "/hero/",
  experience: "/exp/",
  skills: "/skills/",
  projects: "/projects/",
  certifications: "/certifications/",
  recommendations: "/recommendations/",
  login: "/auth/login",
  logout: "/auth/logout",
  me: "/auth/me",
} as const

/** Auth calls are never redirected to the login page on a 401 (a wrong password is a 400/401 by design). */
export const AUTH_PATH_PREFIX = "/auth/"

/** Per-attempt timeout. Without it a hung connection keeps a page loading forever. */
export const REQUEST_TIMEOUT_MS = 10_000
/** Writes are never retried, so give them longer to survive a backend cold start. */
export const WRITE_TIMEOUT_MS = 30_000
/** Retries for safe (idempotent) requests only: 2 retries = up to 3 attempts. */
export const MAX_RETRIES = 2
export const RETRY_BASE_DELAY_MS = 400

/** 400ms, 1200ms (+ jitter) so retries from several sections don't land together. */
export function retryDelay(attempt: number): number {
  return RETRY_BASE_DELAY_MS * 3 ** (attempt - 1) + Math.random() * 200
}

/** No response, or a 5xx other than 501 (Not Implemented never heals on retry). */
export function isRetryableStatus(status: number | undefined): boolean {
  if (status === undefined) return true
  return status >= 500 && status !== 501
}

export function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}
