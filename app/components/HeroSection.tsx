'use client'
import { useEffect, useState } from "react"
import Image from "next/image"
import type { Hero } from "../type"
import { usePrefersReducedMotion } from "./hooks"
import { RESUME_URL } from "./constants"
import { SkeletonBlock } from "./ui"

type Status = "loading" | "ready" | "error"

const FALLBACK_GREETING = "hi, Eric here"

/** Types the greeting one letter at a time; shows it whole when reduced motion is on. */
function TypedGreeting({ text }: { text: string }) {
  const reducedMotion = usePrefersReducedMotion()
  const [count, setCount] = useState(0)

  useEffect(() => {
    if (reducedMotion) return
    const timer = window.setInterval(() => {
      setCount((current) => {
        if (current >= text.length) {
          window.clearInterval(timer)
          return current
        }
        return current + 1
      })
    }, 110)
    return () => window.clearInterval(timer)
  }, [text, reducedMotion])

  const shown = reducedMotion ? text : text.slice(0, count)

  return (
    <h1 className="font-mono font-extrabold tracking-tight text-ink text-5xl lg:text-7xl leading-tight">
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">{shown}</span>
      <span aria-hidden="true" className="text-accent motion-safe:animate-pulse">|</span>
    </h1>
  )
}

export default function HeroSection({
  hero,
  status,
  yearsLabel,
  projectCount,
  projectsStatus,
}: {
  hero: Hero
  status: Status
  yearsLabel: string
  projectCount: number
  projectsStatus: Status
}) {
  const loading = status === "loading"
  const greeting = hero.greeting || FALLBACK_GREETING
  const contactHref = hero.email ? `mailto:${hero.email}` : "#contact"
  const showProjects = projectsStatus === "loading" || (projectsStatus === "ready" && projectCount > 0)

  return (
    <section
      id="top"
      aria-label="Introduction"
      className="relative lg:min-h-svh flex items-center overflow-hidden bg-surface pt-16"
    >
      {/* Background art from the CMS, under a scrim so the text stays readable. */}
      {hero.imageBG && (
        <Image src={hero.imageBG} alt="" fill priority sizes="100vw" className="object-cover" />
      )}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-surface/85 lg:bg-transparent lg:bg-linear-to-r lg:from-surface lg:via-surface/95 lg:to-surface/75"
      />
      <div aria-hidden="true" className="absolute inset-0 scanline pointer-events-none" />
      <div aria-hidden="true" className="hidden lg:block absolute w-16 h-24 border-b border-l left-5 bottom-5 border-accent/30 pointer-events-none" />
      <div aria-hidden="true" className="hidden lg:block absolute w-16 h-24 border-t border-r right-5 top-20 border-accent-2/30 pointer-events-none" />

      <div className="relative w-full px-5 lg:px-20 py-16 lg:py-24 flex flex-col lg:flex-row lg:items-center lg:justify-center gap-10 lg:gap-20">
        {/* Photo */}
        {(loading || hero.profile) && (
          <div className="relative shrink-0 w-28 lg:w-[360px] aspect-5/6 rounded-2xl overflow-hidden">
            {loading ? (
              <SkeletonBlock className="absolute inset-0 rounded-2xl" />
            ) : (
              <>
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
              </>
            )}
          </div>
        )}

        {/* Intro */}
        <div className="lg:max-w-2xl flex flex-col items-start gap-6">
          {loading ? (
            <div className="w-full space-y-5" aria-busy="true" aria-label="Loading introduction">
              <SkeletonBlock className="h-14 lg:h-20 w-4/5" />
              <SkeletonBlock className="h-5 w-1/2" />
              <SkeletonBlock className="h-4 w-full" />
              <SkeletonBlock className="h-4 w-11/12" />
              <SkeletonBlock className="h-4 w-3/5" />
            </div>
          ) : (
            <>
              <TypedGreeting key={greeting} text={greeting} />
              {hero.subtitle && (
                <p className="font-mono text-base lg:text-lg text-accent">
                  <span className="text-accent-2">npm</span> <span className="text-ink">i</span> {hero.subtitle}{" "}
                  <span className="text-muted">--full-stack</span>
                </p>
              )}
              {hero.description && (
                <p className="text-lg lg:text-xl leading-relaxed text-muted max-w-xl">{hero.description}</p>
              )}
            </>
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
              {hero.email && <span className="sr-only"> by email</span>}
            </a>
          </div>

          {!loading && (
            <dl className="flex items-end gap-10 pt-4">
              {hero.expStart && (
                <div className="flex flex-col-reverse gap-1">
                  <dt className="text-sm text-muted">Years of experience</dt>
                  <dd className="font-mono text-4xl font-semibold text-accent">{yearsLabel}</dd>
                </div>
              )}
              {showProjects && (
                <div className="flex flex-col-reverse gap-1">
                  <dt className="text-sm text-muted">Projects</dt>
                  <dd className="font-mono text-4xl font-semibold text-accent">
                    {projectsStatus === "loading" ? <SkeletonBlock className="h-10 w-10" /> : projectCount}
                  </dd>
                </div>
              )}
            </dl>
          )}
        </div>
      </div>
    </section>
  )
}
