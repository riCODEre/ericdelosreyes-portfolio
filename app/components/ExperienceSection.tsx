'use client'
import { useRef, useState, type KeyboardEvent } from "react"
import Image from "next/image"
import { Gpu } from "lucide-react"
import type { WorkExp } from "@/lib/types/content"
import { Chip, SECTION_SHELL, SectionHeading } from "./ui"

const PANEL_ID = "job-panel"
const tabId = (work: WorkExp) => `job-tab-${work.id}`

/** Arrow keys step between jobs (WAI-ARIA tabs pattern). */
const STEP_KEYS: Record<string, number> = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }

export default function ExperienceSection({ index, items }: { index: number; items: WorkExp[] }) {
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])

  const selectedIndex = Math.max(0, items.findIndex((work) => work.id === selectedId))
  const current = items[selectedIndex]

  const onTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    let next: number | null = null
    if (event.key in STEP_KEYS) next = (selectedIndex + STEP_KEYS[event.key] + items.length) % items.length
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
                id={tabId(work)}
                aria-selected={selected}
                aria-controls={PANEL_ID}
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

        {current && (
          <div id={PANEL_ID} role="tabpanel" aria-labelledby={tabId(current)} tabIndex={0} className="space-y-6">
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
                  <li key={`${current.id}-${i}`} className="flex items-start gap-4 text-muted text-base lg:text-lg leading-relaxed">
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
        )}
      </div>
    </section>
  )
}
