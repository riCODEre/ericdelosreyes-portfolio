/**
 * Portfolio content as the API returns it (portfolio backend, /api/v1).
 * One set of types for the public site and the /fixer admin; field names match
 * the backend's JSON exactly, so never rename them here.
 */

/** The single hero row. `about` lives on it too and is edited in its own admin section. */
export type Hero = {
  id: number
  greeting: string
  subtitle: string
  description: string
  /** ISO date the owner started working; the site turns it into "N+ years". */
  expStart: string
  email: string
  /** Image URLs (Cloudinary). Empty string when not set. */
  profile: string
  imageBG: string
  about: string
}

export type WorkExp = {
  id: number
  /** Short unique key per job. */
  tag: string
  /** Company logo image URL. */
  link: string
  position: string
  /** Free text, shown as written ("April 2026 - Present"). */
  date: string
  company: string
  /** One bullet per entry. */
  desc: string[]
  skill: string[]
  sortOrder?: number
}

/** A skill group. */
export type Skill = {
  id?: number
  title: string
  skillSet: string[]
  /** Position on the site, lowest first. Older API versions leave it out. */
  sortOrder?: number
}

export type Project = {
  id: number
  title: string
  /** Short label on the card: Work, Personal, School… */
  type: string
  desc: string
  link: string
  skill: string[]
  sortOrder?: number
}

export type Cert = {
  id?: number
  title: string
  issuer: string
  year: number
  link: string
  sortOrder?: number
}

export type Recommendation = {
  id?: number
  name: string
  positionCompany: string
  remark: string
  sortOrder?: number
}
