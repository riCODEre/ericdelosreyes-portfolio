const URL_PATTERN = /^https?:\/\/\S+\.\S+/i
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** A full http(s) link. Empty is allowed here; callers decide whether the field is required. */
export function isValidUrl(value: string): boolean {
  const trimmed = value.trim()
  if (!trimmed) return true
  if (!URL_PATTERN.test(trimmed)) return false
  try {
    new URL(trimmed)
    return true
  } catch {
    return false
  }
}

export function isValidEmail(value: string): boolean {
  return EMAIL_PATTERN.test(value.trim())
}

/** Field error messages shared by several forms. */
export const MESSAGES = {
  fixFields: "Fix the highlighted fields before saving.",
  fullLink: "Enter a full link starting with https://.",
} as const
