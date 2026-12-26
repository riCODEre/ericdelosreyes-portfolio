import { PERSON } from "@/lib/site"

/** Identity facts live in lib/site.ts (also used by metadata and JSON-LD); these are the page's names for them. */
export const OWNER_NAME = PERSON.name

const [github, linkedin] = PERSON.sameAs
export const SOCIAL_LINKS = { github, linkedin } as const

export const RESUME_URL = "/files/EricDelosReyes_Resume_Current.pdf"
