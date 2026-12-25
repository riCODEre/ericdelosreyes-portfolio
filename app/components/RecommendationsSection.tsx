import { Quote } from "lucide-react"
import type { Recommendation } from "../type"
import { PAIRED_SHELL, SECTION_SHELL, SectionHeading, SkeletonCards } from "./ui"

export default function RecommendationsSection({
  index,
  items,
  loading,
  paired = false,
}: {
  index: number
  /** Sharing a desktop row with another short section: one column, no side padding. */
  paired?: boolean
  items: Recommendation[]
  loading: boolean
}) {
  return (
    <section id="recommendations" aria-labelledby="recommendations-title" className={paired ? PAIRED_SHELL : SECTION_SHELL}>
      <SectionHeading id="recommendations-title" index={index} title="Recommendations" />
      <ul className={`mt-12 grid grid-cols-1 gap-6 ${paired ? "" : "lg:grid-cols-2"}`} aria-busy={loading || undefined}>
        {loading ? (
          <SkeletonCards count={1} />
        ) : (
          items.map((rec, i) => (
            <li key={rec.id ?? i} className="p-6 lg:p-8 border border-line">
              <figure className="flex flex-col gap-5 h-full">
                <Quote size={24} aria-hidden="true" className="text-accent/50" />
                <blockquote className="italic text-ink text-lg leading-relaxed">
                  <p>&ldquo;{rec.remark}&rdquo;</p>
                </blockquote>
                <figcaption className="mt-auto pt-5 border-t border-line">
                  <span className="block text-ink font-semibold">{rec.name}</span>
                  {rec.positionCompany && <span className="block text-accent text-sm">{rec.positionCompany}</span>}
                </figcaption>
              </figure>
            </li>
          ))
        )}
      </ul>
    </section>
  )
}
