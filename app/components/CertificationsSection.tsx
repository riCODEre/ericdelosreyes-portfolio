import { ArrowUpRight, Award } from "lucide-react"
import type { Cert } from "../type"
import { ExternalAnchor, PAIRED_SHELL, SECTION_SHELL, SectionHeading, SkeletonCards } from "./ui"

export default function CertificationsSection({
  index,
  items,
  loading,
  paired = false,
}: {
  index: number
  /** Sharing a desktop row with another short section: one column, no side padding. */
  paired?: boolean
  items: Cert[]
  loading: boolean
}) {
  return (
    <section id="certifications" aria-labelledby="certifications-title" className={paired ? PAIRED_SHELL : SECTION_SHELL}>
      <SectionHeading id="certifications-title" index={index} title="Certifications" tone="accent-2" />
      <ul className={`mt-12 grid grid-cols-1 gap-6 ${paired ? "" : "lg:grid-cols-3"}`} aria-busy={loading || undefined}>
        {loading ? (
          <SkeletonCards count={1} />
        ) : (
          items.map((cert, i) => (
            <li key={cert.id ?? i} className="flex flex-col gap-4 p-6 lg:p-8 border border-line">
              <Award size={28} aria-hidden="true" className="text-accent-2" />
              <h3 className="font-mono text-lg lg:text-xl font-bold text-ink">{cert.title}</h3>
              <p className="text-muted">
                {cert.issuer}
                {cert.year ? <span className="text-accent"> · {cert.year}</span> : null}
              </p>
              {cert.link && (
                <ExternalAnchor
                  href={cert.link}
                  className="mt-auto inline-flex items-center gap-2 w-fit font-mono text-accent-2 hover:underline underline-offset-4"
                >
                  View credential
                  <span className="sr-only">: {cert.title}</span>
                  <ArrowUpRight size={16} aria-hidden="true" />
                </ExternalAnchor>
              )}
            </li>
          ))
        )}
      </ul>
    </section>
  )
}
