import type { Cert, Hero, Project, Recommendation, Skill, WorkExp } from "@/lib/types/content"
import { apiClient } from "./client"
import { ENDPOINTS } from "./config"

/**
 * Typed calls for the /fixer admin. Components and hooks use these, never raw
 * paths, so an endpoint change is made once here. Every call sends the session
 * cookie (see ./client.ts).
 */

export const authApi = {
  login: (email: string, password: string) => apiClient.post(ENDPOINTS.login, { email, password }),
  logout: () => apiClient.post(ENDPOINTS.logout),
  /** Resolves when the session cookie is valid; rejects with 401 when it is not. */
  me: () => apiClient.get(ENDPOINTS.me),
}

/** What the hero form sends: every field except the id. */
export type HeroPayload = Omit<Hero, "id">

export const heroApi = {
  /** Rejects with 404 when no hero row exists yet. */
  get: () => apiClient.get<Hero>(ENDPOINTS.hero).then((response) => response.data),
  create: (payload: HeroPayload) => apiClient.post<Hero>(ENDPOINTS.hero, payload).then((response) => response.data),
  update: (id: number, payload: HeroPayload) =>
    apiClient.put<Hero>(`${ENDPOINTS.hero}${id}`, payload).then((response) => response.data),
  updateAbout: (id: number, about: string) =>
    apiClient.patch<Hero>(`${ENDPOINTS.hero}${id}/about`, { about }).then((response) => response.data),
}

/** CRUD for one list collection (experience, skills, projects, certifications, recommendations). */
export type ListResource<T> = {
  list: () => Promise<T[]>
  create: (payload: object) => Promise<T>
  update: (id: number, payload: object) => Promise<T>
  remove: (id: number) => Promise<void>
}

function listResource<T>(path: string): ListResource<T> {
  return {
    list: () => apiClient.get<T[]>(path).then((response) => response.data),
    create: (payload) => apiClient.post<T>(path, payload).then((response) => response.data),
    update: (id, payload) => apiClient.put<T>(`${path}${id}`, payload).then((response) => response.data),
    remove: (id) => apiClient.delete(`${path}${id}`).then(() => undefined),
  }
}

export const experienceApi = listResource<WorkExp>(ENDPOINTS.experience)
export const skillsApi = listResource<Skill>(ENDPOINTS.skills)
export const projectsApi = listResource<Project>(ENDPOINTS.projects)
export const certificationsApi = listResource<Cert>(ENDPOINTS.certifications)
export const recommendationsApi = listResource<Recommendation>(ENDPOINTS.recommendations)
