'use client';
import { useEffect, useState } from "react";
import axios from "axios"
import { Cert, Hero, Project, Recommendation, Skill, WorkExp } from './type'
import { apiClient } from "./services"
import { useActiveSection } from "./components/hooks"
import SiteHeader, { type NavItem } from "./components/SiteHeader"
import HeroSection from "./components/HeroSection"
import AboutSection from "./components/AboutSection"
import ExperienceSection from "./components/ExperienceSection"
import ProjectsSection from "./components/ProjectsSection"
import SkillsSection from "./components/SkillsSection"
import CertificationsSection from "./components/CertificationsSection"
import RecommendationsSection from "./components/RecommendationsSection"
import ContactSection from "./components/ContactSection"

const DEFAULT_HERO: Hero = {
  id: 0,
  greeting: "",
  subtitle: "",
  description: "",
  expStart: "",
  email: "",
  profile: "",
  imageBG: "",
  about: "",
}

type SectionKey = "hero" | "exp" | "skills" | "projects" | "certifications" | "recommendations"
type SectionStatus = "loading" | "ready" | "error"

const INITIAL_STATUS: Record<SectionKey, SectionStatus> = {
  hero: "loading",
  exp: "loading",
  skills: "loading",
  projects: "loading",
  certifications: "loading",
  recommendations: "loading",
}

// Page order. Projects sit before Skills: visitors judge work before a tool list.
// `nav` marks the sections worth a header link; the one-card sections are reached by scrolling.
type PageSection = { id: string; name: string; nav: boolean }
const PAGE_SECTIONS: PageSection[] = [
  { id: "about", name: "About", nav: true },
  { id: "experience", name: "Experience", nav: true },
  { id: "projects", name: "Projects", nav: true },
  { id: "skills", name: "Skills", nav: true },
  { id: "certifications", name: "Certifications", nav: false },
  { id: "recommendations", name: "Recommendations", nav: false },
  { id: "contact", name: "Contact", nav: true },
]

export default function Home() {
  const [status, setStatus] = useState<Record<SectionKey, SectionStatus>>(INITIAL_STATUS)
  const [hero, setHero] = useState<Hero>(DEFAULT_HERO)
  const [workExperiences, setWorkExperiences] = useState<WorkExp[]>([])
  const [skills, setSkills] = useState<Skill[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  const [certifications, setCertifications] = useState<Cert[]>([])
  const [recommendations, setRecommendations] = useState<Recommendation[]>([])

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller

    // Each section loads on its own: one slow or failing endpoint never blanks the page.
    function load<T>(key: SectionKey, path: string, parse: (data: unknown) => T, apply: (value: T) => void) {
      apiClient
        .get(path, { signal })
        .then((response) => {
          if (signal.aborted) return
          apply(parse(response.data))
          setStatus((prev) => ({ ...prev, [key]: "ready" }))
        })
        .catch((error: unknown) => {
          if (signal.aborted) return
          console.warn(`[portfolio] ${key} could not be loaded (${describeError(error)}); section hidden.`)
          setStatus((prev) => ({ ...prev, [key]: "error" }))
        })
    }

    load("hero", "/hero/", parseHero, setHero)
    load("exp", "/exp/", (data) => parseList<WorkExp>(data, ["desc", "skill"]), setWorkExperiences)
    load("skills", "/skills/", (data) => parseList<Skill>(data, ["skillSet"]), setSkills)
    load("projects", "/projects/", (data) => parseList<Project>(data, ["skill"]), setProjects)
    load("certifications", "/certifications/", (data) => parseList<Cert>(data), setCertifications)
    load("recommendations", "/recommendations/", (data) => parseList<Recommendation>(data), setRecommendations)

    return () => controller.abort()
  }, [])

  // A section shows a skeleton while loading, its content once loaded, and is
  // left out entirely if it failed (after retries) or came back empty.
  const shows = (key: SectionKey, hasContent: boolean) =>
    status[key] === "loading" || (status[key] === "ready" && hasContent)

  const visible: Record<string, boolean> = {
    about: shows("hero", Boolean(hero.about)),
    experience: shows("exp", workExperiences.length > 0),
    projects: shows("projects", projects.length > 0),
    skills: shows("skills", skills.length > 0),
    certifications: shows("certifications", certifications.length > 0),
    recommendations: shows("recommendations", recommendations.length > 0),
    contact: true,
  }

  const shownSections = PAGE_SECTIONS.filter((section) => visible[section.id])
  const numberOf = (id: string) => shownSections.findIndex((section) => section.id === id) + 1
  const navItems: NavItem[] = shownSections
    .filter((section) => section.nav)
    .map((section) => ({ id: section.id, name: section.name }))
  // Pair them only while both are short; longer lists get their own full-width rows.
  const pairShort =
    visible.certifications && visible.recommendations && certifications.length <= 2 && recommendations.length <= 2
  const activeId = useActiveSection(shownSections.map((section) => section.id))

  return (
    <div className="site min-h-screen bg-surface text-ink">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:px-4 focus:py-2 focus:bg-surface focus:text-accent focus:border focus:border-accent"
      >
        Skip to content
      </a>
      <SiteHeader items={navItems} activeId={activeId} />

      <main id="main" tabIndex={-1} className="focus:outline-none">
        <HeroSection
          hero={hero}
          status={status.hero}
          yearsLabel={formatExperience(hero.expStart)}
          projectCount={projects.length}
          projectsStatus={status.projects}
        />
        {visible.about && (
          <AboutSection index={numberOf("about")} text={hero.about} loading={status.hero === "loading"} />
        )}
        {visible.experience && (
          <ExperienceSection index={numberOf("experience")} items={workExperiences} loading={status.exp === "loading"} />
        )}
        {visible.projects && (
          <ProjectsSection index={numberOf("projects")} items={projects} loading={status.projects === "loading"} />
        )}
        {visible.skills && (
          <SkillsSection index={numberOf("skills")} items={skills} loading={status.skills === "loading"} />
        )}
        {/* Two short sections: side by side on desktop so neither leaves an empty row. */}
        {(visible.certifications || visible.recommendations) && (
          <div className={pairShort ? "bg-surface px-5 lg:px-20 grid lg:grid-cols-2 lg:gap-16" : undefined}>
            {visible.certifications && (
              <CertificationsSection
                index={numberOf("certifications")}
                items={certifications}
                loading={status.certifications === "loading"}
                paired={pairShort}
              />
            )}
            {visible.recommendations && (
              <RecommendationsSection
                index={numberOf("recommendations")}
                items={recommendations}
                loading={status.recommendations === "loading"}
                paired={pairShort}
              />
            )}
          </div>
        )}
        <ContactSection index={numberOf("contact")} email={hero.email} loading={status.hero === "loading"} />
      </main>

      <footer className="border-t border-line bg-surface py-6 px-5 text-center text-sm text-muted">
        <p>
          © <span suppressHydrationWarning>{new Date().getFullYear()}</span> Eric Delos Reyes. All rights reserved.
        </p>
      </footer>
    </div>
  )
}

function formatExperience(startDate: string | Date): string {
  if (!startDate) {
    return "0+";
  }

  const start = new Date(startDate);
  if (Number.isNaN(start.getTime())) {
    return "0+";
  }

  const now = new Date();

  const diffMs = now.getTime() - start.getTime();
  const diffYears = diffMs / (1000 * 60 * 60 * 24 * 365.25);

  if (diffYears < 1) {
    return "<1";
  } else {
    return `${Math.floor(diffYears)}+`;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function parseHero(data: unknown): Hero {
  if (!isRecord(data)) throw new Error("unexpected hero response")
  return { ...DEFAULT_HERO, ...(data as Partial<Hero>) }
}

// Keeps only object rows and makes sure the listed fields are string arrays,
// so a malformed row can't crash a `.map()` in the render.
function parseList<T>(data: unknown, arrayFields: string[] = []): T[] {
  if (!Array.isArray(data)) throw new Error("unexpected list response")
  return data.filter(isRecord).map((row) => {
    const fixed: Record<string, unknown> = { ...row }
    for (const field of arrayFields) {
      const value = row[field]
      fixed[field] = Array.isArray(value) ? value.filter((item) => typeof item === "string") : []
    }
    return fixed as T
  })
}

function describeError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    return error.response ? `HTTP ${error.response.status}` : (error.code ?? "network error")
  }
  return error instanceof Error ? error.message : "unknown error"
}
