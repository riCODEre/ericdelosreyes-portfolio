import type { Skill } from "@/lib/types/content"
import { Chip, SECTION_SHELL, SectionHeading } from "./ui"

export default function SkillsSection({ index, items }: { index: number; items: Skill[] }) {
  return (
    <section id="skills" aria-labelledby="skills-title" className={SECTION_SHELL}>
      <SectionHeading id="skills-title" index={index} title="Skills" tone="accent-2" />
      <ul className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {items.map((group, i) => (
          <li key={group.id ?? `${group.title}-${i}`} className="p-6 lg:p-8 border border-line space-y-5">
            <h3 className="font-mono font-bold text-accent-2">
              <span aria-hidden="true">{"// "}</span>
              {group.title}
            </h3>
            <ul className="flex flex-wrap gap-2">
              {group.skillSet.map((name, j) => (
                <Chip key={`${name}-${j}`}>{name}</Chip>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </section>
  )
}
