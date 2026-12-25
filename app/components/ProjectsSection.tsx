import { ArrowUpRight } from "lucide-react"
import type { Project } from "../type"
import { Chip, ExternalAnchor, SECTION_SHELL, SectionHeading, SkeletonCards } from "./ui"

/** Names the link by where it goes, so "View code" never opens a screenshot. */
function projectLink(url: string): { href: string; label: string } | null {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return null
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null
  if (parsed.hostname === "github.com" || parsed.hostname.endsWith(".github.com")) {
    return { href: url, label: "View code" }
  }
  if (/\.(png|jpe?g|webp|gif|avif)$/i.test(parsed.pathname)) {
    return { href: url, label: "View screenshot" }
  }
  return { href: url, label: "Visit site" }
}

export default function ProjectsSection({
  index,
  items,
  loading,
}: {
  index: number
  items: Project[]
  loading: boolean
}) {
  return (
    <section id="projects" aria-labelledby="projects-title" className={SECTION_SHELL}>
      <SectionHeading id="projects-title" index={index} title="Projects" />
      <ul className="mt-12 grid grid-cols-1 lg:grid-cols-2 gap-6" aria-busy={loading || undefined}>
        {loading ? (
          <SkeletonCards count={4} />
        ) : (
          items.map((project) => {
            const link = projectLink(project.link)
            return (
              <li
                key={project.id}
                className="flex flex-col gap-5 p-6 lg:p-8 border border-line hover:border-accent/50 transition-colors bg-raised/40"
              >
                <div className="flex flex-wrap items-center gap-3">
                  <h3 className="font-mono text-xl lg:text-2xl font-bold text-accent">{project.title}</h3>
                  {project.type && (
                    <span className="text-sm rounded-tl-xl rounded-br-xl text-accent-2 px-2 py-0.5 border border-accent-2/40">
                      {project.type}
                    </span>
                  )}
                </div>
                {project.desc && <p className="text-muted text-base lg:text-lg leading-relaxed">{project.desc}</p>}
                {project.skill.length > 0 && (
                  <ul aria-label="Built with" className="flex flex-wrap gap-2">
                    {project.skill.map((skill, i) => (
                      <Chip key={`${skill}-${i}`}>{skill}</Chip>
                    ))}
                  </ul>
                )}
                {link && (
                  <ExternalAnchor
                    href={link.href}
                    className="mt-auto inline-flex items-center gap-2 w-fit font-mono text-accent-2 hover:underline underline-offset-4"
                  >
                    {link.label}
                    <span className="sr-only">: {project.title}</span>
                    <ArrowUpRight size={16} aria-hidden="true" />
                  </ExternalAnchor>
                )}
              </li>
            )
          })
        )}
      </ul>
    </section>
  )
}
