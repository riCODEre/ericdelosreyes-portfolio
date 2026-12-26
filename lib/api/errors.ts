import axios from "axios"

/** HTTP status of an API failure, or undefined when no response came back. */
export function errorStatus(error: unknown): number | undefined {
  return axios.isAxiosError(error) ? error.response?.status : undefined
}

export function isUnauthorized(error: unknown): boolean {
  return errorStatus(error) === 401
}

export function isNotFound(error: unknown): boolean {
  return errorStatus(error) === 404
}

type ValidationIssue = { loc?: (string | number)[]; msg?: string }

/** Turns an API failure into a message the owner can act on. */
export function describeApiError(error: unknown, fallback: string): string {
  if (!axios.isAxiosError(error)) return fallback

  if (!error.response) {
    if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
      return "The server took too long to respond. Refresh to check what was saved."
    }
    return "Could not reach the server. Check your connection and try again."
  }

  const { status, data } = error.response
  const detail: unknown = (data as { detail?: unknown } | undefined)?.detail
  if (status === 401) return "Your session expired. Redirecting to login..."
  if (status === 404) return "This item no longer exists. Refresh the page."
  if (status === 422) {
    if (Array.isArray(detail) && detail.length > 0) {
      const issue = detail[0] as ValidationIssue
      const field = (issue.loc ?? []).filter((part) => part !== "body").join(".")
      return `Invalid ${field || "field"}: ${issue.msg ?? "check the value"}`
    }
    return "Some fields are invalid. Check them and try again."
  }
  // The API returns a readable JSON detail for 409/500/503 and friends.
  if (typeof detail === "string" && detail.trim()) return detail
  if (status >= 500) return "Server error. Please try again in a moment."
  return fallback
}
