import Image from "next/image"
import type { Hero } from "@/lib/types/content"
import { RESUME_URL } from "./constants"
import TypedGreeting from "./TypedGreeting"

const FALLBACK_GREETING = "hi, Eric here"
const YEAR_MS = 1000 * 60 * 60 * 24 * 365.25

/** "3+" years since the career start date; "<1" in the first year. */
export function formatExperience(startDate: string): string {
  const start = new Date(startDate)
  if (!startDate || Number.isNaN(start.getTime())) return "0+"
  const years = (Date.now() - start.getTime()) / YEAR_MS
  return years < 1 ? "<1" : `${Math.floor(years)}+`
}

/**
 * Always rendered. When the hero failed to load (`hero` null) it falls back to a
 * plain greeting and the two buttons, so the page never opens on a blank screen.
 */
export default function HeroSection({ hero, projectCount }: { hero: Hero | null; projectCount: number }) {
  const greeting = hero?.greeting || FALLBACK_GREETING
  const contactHref = hero?.email ? `mailto:${hero.email}` : "#contact"

  return (
    <section
      id="top"
      aria-label="Introduction"
      className="relative lg:min-h-svh flex items-center overflow-hidden bg-surface pt-16"
    >
      {/* Background art from the CMS, under a scrim so the text stays readable. */}
      {hero?.imageBG && <Image src={hero.imageBG} alt="" fill priority sizes="100vw" className="object-cover" />}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-surface/85 lg:bg-transparent lg:bg-linear-to-r lg:from-surface lg:via-surface/95 lg:to-surface/75"
      />
      <div aria-hidden="true" className="absolute inset-0 scanline pointer-events-none" />
      <div aria-hidden="true" className="hidden lg:block absolute w-16 h-24 border-b border-l left-5 bottom-5 border-accent/30 pointer-events-none" />
      <div aria-hidden="true" className="hidden lg:block absolute w-16 h-24 border-t border-r right-5 top-20 border-accent-2/30 pointer-events-none" />

      <div className="relative w-full px-5 lg:px-20 py-16 lg:py-24 flex flex-col lg:flex-row lg:items-center lg:justify-center gap-10 lg:gap-20">
        {hero?.profile && (
          <div className="relative shrink-0 w-28 lg:w-[360px] aspect-5/6 rounded-2xl overflow-hidden">
            <Image
              src={hero.profile}
              alt="Portrait of Eric Delos Reyes"
              fill
              priority
              sizes="(min-width: 1024px) 360px, 112px"
              className="object-cover object-top"
            />
            <div aria-hidden="true" className="hidden lg:block absolute w-6 h-6 border-t border-l left-5 top-5 border-accent/50" />
            <div aria-hidden="true" className="hidden lg:block absolute w-6 h-6 border-t border-r right-5 top-5 border-accent/50" />
            <div aria-hidden="true" className="hidden lg:block absolute w-6 h-6 border-b border-l left-5 bottom-5 border-accent-2/50" />
            <div aria-hidden="true" className="hidden lg:block absolute w-6 h-6 border-b border-r right-5 bottom-5 border-accent-2/50" />
          </div>
        )}

        <div className="lg:max-w-2xl flex flex-col items-start gap-6">
          <TypedGreeting key={greeting} text={greeting} />
          {hero?.subtitle && (
            <p className="font-mono text-base lg:text-lg text-accent">
              <span className="text-accent-2">npm</span> <span className="text-ink">i</span> {hero.subtitle}{" "}
              <span className="text-muted">--full-stack</span>
            </p>
          )}
          {hero?.description && (
            <p className="text-lg lg:text-xl leading-relaxed text-muted max-w-xl">{hero.description}</p>
          )}

          <div className="flex flex-wrap gap-4 pt-2">
            <a
              href={RESUME_URL}
              download
              className="btn-primary inline-flex items-center px-8 py-3 font-mono uppercase text-black"
            >
              Get_Resume
              <span className="sr-only"> (PDF download)</span>
            </a>
            <a
              href={contactHref}
              className="btn-secondary-outline inline-flex items-center px-8 py-3 font-mono uppercase text-accent-2"
            >
              Contact_Me
              {hero?.email && <span className="sr-only"> by email</span>}
            </a>
          </div>

          {(hero?.expStart || projectCount > 0) && (
            <dl className="flex items-end gap-10 pt-4">
              {hero?.expStart && (
                <div className="flex flex-col-reverse gap-1">
                  <dt className="text-sm text-muted">Years of experience</dt>
                  <dd className="font-mono text-4xl font-semibold text-accent">{formatExperience(hero.expStart)}</dd>
                </div>
              )}
              {projectCount > 0 && (
                <div className="flex flex-col-reverse gap-1">
                  <dt className="text-sm text-muted">Projects</dt>
                  <dd className="font-mono text-4xl font-semibold text-accent">{projectCount}</dd>
                </div>
              )}
            </dl>
          )}
        </div>
      </div>
    </section>
  )
}
