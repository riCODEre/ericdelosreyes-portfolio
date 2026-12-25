'use client'
import { useRef, useState, type KeyboardEvent } from "react"
import Image from "next/image"
import { Gpu } from "lucide-react"
import type { WorkExp } from "../type"
import { Chip, SECTION_SHELL, SectionHeading, SkeletonBlock } from "./ui"

export default function ExperienceSection({
  index,
  items,
  loading,
}: {
  index: number
  items: WorkExp[]
  loading: boolean
}) {
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])

  const selectedIndex = Math.max(0, items.findIndex((work) => work.id === selectedId))
  const current = items[selectedIndex]

  // Arrow keys move between jobs (WAI-ARIA tabs pattern).
  const onTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const keys: Record<string, number> = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }
    let next: number | null = null
    if (event.key in keys) next = (selectedIndex + keys[event.key] + items.length) % items.length
    else if (event.key === "Home") next = 0
    else if (event.key === "End") next = items.length - 1
    if (next === null) return
    event.preventDefault()
    setSelectedId(items[next].id)
    tabRefs.current[next]?.focus()
  }

  return (
    <section id="experience" aria-labelledby="experience-title" className={SECTION_SHELL}>
      <SectionHeading id="experience-title" index={index} title="Experience" />

      <div className="mt-12 grid lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] gap-8 lg:gap-16 items-start">
        {/* Job switcher */}
        {loading ? (
          <div className="flex flex-wrap lg:flex-col gap-3" aria-hidden="true">
            {[0, 1].map((i) => (
              <div key={i} className="flex items-center gap-4 border border-line p-4 w-full sm:w-auto lg:w-full">
                <SkeletonBlock className="w-12 h-12 rounded-full" />
                <div className="space-y-2 flex-1">
                  <SkeletonBlock className="h-4 w-32" />
                  <SkeletonBlock className="h-3 w-24" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div role="tablist" aria-label="Jobs" className="flex flex-wrap lg:flex-col gap-3">
            {items.map((work, i) => {
              const selected = i === selectedIndex
              return (
                <button
                  key={work.id}
                  ref={(el) => {
                    tabRefs.current[i] = el
                  }}
                  type="button"
                  role="tab"
                  id={`job-tab-${work.id}`}
                  aria-selected={selected}
                  aria-controls="job-panel"
                  tabIndex={selected ? 0 : -1}
                  onClick={() => setSelectedId(work.id)}
                  onKeyDown={onTabKeyDown}
                  className={`flex items-center gap-4 p-4 text-left border transition-colors cursor-pointer w-full sm:w-auto lg:w-full ${
                    selected ? "border-accent bg-accent/5" : "border-line hover:border-accent/50"
                  }`}
                >
                  {work.link ? (
                    <Image
                      src={work.link}
                      alt=""
                      width={48}
                      height={48}
                      className="w-12 h-12 rounded-full object-contain p-1 bg-white shrink-0"
                    />
                  ) : (
                    <span aria-hidden="true" className="w-12 h-12 rounded-full bg-raised shrink-0" />
                  )}
                  <span className="min-w-0">
                    <span className={`block font-semibold ${selected ? "text-ink" : "text-muted"}`}>{work.company}</span>
                    <span className="block text-sm text-muted">{work.date}</span>
                  </span>
                </button>
              )
            })}
          </div>
        )}

        {/* Selected job */}
        {loading ? (
          <div className="space-y-4" aria-hidden="true">
            <SkeletonBlock className="h-6 w-2/3" />
            <SkeletonBlock className="h-4 w-1/3" />
            <SkeletonBlock className="h-4 w-full" />
            <SkeletonBlock className="h-4 w-11/12" />
            <SkeletonBlock className="h-4 w-4/5" />
          </div>
        ) : (
          current && (
            <div
              id="job-panel"
              role="tabpanel"
              aria-labelledby={`job-tab-${current.id}`}
              tabIndex={0}
              className="space-y-6"
            >
              <div className="space-y-2">
                <h3 className="font-mono text-2xl lg:text-3xl font-semibold text-ink">{current.position}</h3>
                <p className="text-lg">
                  <span className="text-accent-2">{current.company}</span>
                  <span className="text-muted"> · {current.date}</span>
                </p>
              </div>
              {current.desc.length > 0 && (
                <ul className="space-y-4">
                  {current.desc.map((line, i) => (
                    <li key={i} className="flex items-start gap-4 text-muted text-base lg:text-lg leading-relaxed">
                      <Gpu aria-hidden="true" className="w-5 h-5 text-accent-2 mt-1 shrink-0" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              )}
              {current.skill.length > 0 && (
                <ul aria-label="Tools used" className="flex flex-wrap gap-3">
                  {current.skill.map((skill, i) => (
                    <Chip key={`${skill}-${i}`} tone={i % 2 === 0 ? "accent-2" : "accent"}>
                      {skill}
                    </Chip>
                  ))}
                </ul>
              )}
            </div>
          )
        )}
      </div>
    </section>
  )
}
