import { getPortfolioContent } from "@/lib/api/content"
import AboutSection from "./components/AboutSection"
import CertificationsSection from "./components/CertificationsSection"
import ContactSection from "./components/ContactSection"
import ExperienceSection from "./components/ExperienceSection"
import HeroSection from "./components/HeroSection"
import ProjectsSection from "./components/ProjectsSection"
import RecommendationsSection from "./components/RecommendationsSection"
import SiteFooter from "./components/SiteFooter"
import SiteHeader from "./components/SiteHeader"
import SkillsSection from "./components/SkillsSection"
import { PAGE_SECTIONS, SHORT_SECTION_MAX_ITEMS, type NavItem, type SectionId } from "./components/sections"

/**
 * Rendered on the server and cached for 5 minutes (ISR), so visitors, search
 * engines and link previews get the full content as HTML. Keep in step with
 * CONTENT_REVALIDATE_SECONDS in lib/api/content.ts.
 */
export const revalidate = 300

export default async function Home() {
  const { hero, experience, skills, projects, certifications, recommendations } = await getPortfolioContent()

  // A section is left out entirely when it failed to load or came back empty.
  const visible: Record<SectionId, boolean> = {
    about: Boolean(hero?.about),
    experience: Boolean(experience?.length),
    projects: Boolean(projects?.length),
    skills: Boolean(skills?.length),
    certifications: Boolean(certifications?.length),
    recommendations: Boolean(recommendations?.length),
    contact: true,
  }

  const shownSections = PAGE_SECTIONS.filter((section) => visible[section.id])
  const numberOf = (id: SectionId) => shownSections.findIndex((section) => section.id === id) + 1
  const navItems: NavItem[] = shownSections
    .filter((section) => section.nav)
    .map((section) => ({ id: section.id, name: section.name }))

  // Pair certifications and recommendations only while both are short; longer lists get full-width rows.
  const pairShort =
    (certifications?.length ?? 0) > 0 &&
    (certifications?.length ?? 0) <= SHORT_SECTION_MAX_ITEMS &&
    (recommendations?.length ?? 0) > 0 &&
    (recommendations?.length ?? 0) <= SHORT_SECTION_MAX_ITEMS

  return (
    <div className="site min-h-screen bg-surface text-ink">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:px-4 focus:py-2 focus:bg-surface focus:text-accent focus:border focus:border-accent"
      >
        Skip to content
      </a>
      <SiteHeader items={navItems} sectionIds={shownSections.map((section) => section.id)} />

      <main id="main" tabIndex={-1} className="focus:outline-none">
        <HeroSection hero={hero} projectCount={projects?.length ?? 0} />
        {hero && visible.about && <AboutSection index={numberOf("about")} text={hero.about} />}
        {experience && visible.experience && <ExperienceSection index={numberOf("experience")} items={experience} />}
        {projects && visible.projects && <ProjectsSection index={numberOf("projects")} items={projects} />}
        {skills && visible.skills && <SkillsSection index={numberOf("skills")} items={skills} />}
        {/* Two short sections: side by side on desktop so neither leaves an empty row. */}
        {(visible.certifications || visible.recommendations) && (
          <div className={pairShort ? "bg-surface px-5 lg:px-20 grid lg:grid-cols-2 lg:gap-16" : undefined}>
            {certifications && visible.certifications && (
              <CertificationsSection index={numberOf("certifications")} items={certifications} paired={pairShort} />
            )}
            {recommendations && visible.recommendations && (
              <RecommendationsSection index={numberOf("recommendations")} items={recommendations} paired={pairShort} />
            )}
          </div>
        )}
        <ContactSection index={numberOf("contact")} email={hero?.email ?? ""} />
      </main>

      <SiteFooter />
    </div>
  )
}
