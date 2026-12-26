/**
 * Home page sections in page order. Projects sit before Skills: visitors judge
 * work before a tool list. `nav` marks the ones worth a header link; the
 * one-card sections are reached by scrolling.
 */
export const PAGE_SECTIONS = [
  { id: "about", name: "About", nav: true },
  { id: "experience", name: "Experience", nav: true },
  { id: "projects", name: "Projects", nav: true },
  { id: "skills", name: "Skills", nav: true },
  { id: "certifications", name: "Certifications", nav: false },
  { id: "recommendations", name: "Recommendations", nav: false },
  { id: "contact", name: "Contact", nav: true },
] as const

export type SectionId = (typeof PAGE_SECTIONS)[number]["id"]

export type NavItem = { id: SectionId; name: string }

/** A section with at most this many cards can share a desktop row with another. */
export const SHORT_SECTION_MAX_ITEMS = 2
