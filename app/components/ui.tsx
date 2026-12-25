import type { AnchorHTMLAttributes, ReactNode } from "react"

/** Section heading in the site's terminal style: "01. About_Me". */
export function SectionHeading({
  id,
  index,
  title,
  tone = "accent",
  center = false,
}: {
  id: string
  index: number
  title: string
  tone?: "accent" | "accent-2"
  center?: boolean
}) {
  const color = tone === "accent" ? "text-accent" : "text-accent-2"
  const rule = tone === "accent" ? "border-accent" : "border-accent-2"
  return (
    <div className={`flex items-center gap-4 ${center ? "justify-center" : ""}`}>
      <span aria-hidden="true" className={`border-b ${rule} w-8`} />
      <h2 id={id} className="font-mono font-bold text-3xl lg:text-5xl tracking-tight">
        <span className={color}>{String(index).padStart(2, "0")}.</span>{" "}
        <span className="text-ink">{title}</span>
      </h2>
      {center && <span aria-hidden="true" className={`border-b ${rule} w-8`} />}
    </div>
  )
}

/** Link that leaves the site: new tab, no opener, and says so to screen readers. */
export function ExternalAnchor({
  children,
  ...props
}: AnchorHTMLAttributes<HTMLAnchorElement> & { children: ReactNode }) {
  return (
    <a target="_blank" rel="noopener noreferrer" {...props}>
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  )
}

/** Small tag used for skills and project tech. */
export function Chip({ children, tone = "accent" }: { children: ReactNode; tone?: "accent" | "accent-2" }) {
  const styles =
    tone === "accent"
      ? "text-accent border-accent/40 bg-accent/5"
      : "text-accent-2 border-accent-2/40 bg-accent-2/5"
  return (
    <li className={`w-fit py-1 px-3 text-sm border rounded-tl-sm rounded-br-sm ${styles}`}>{children}</li>
  )
}

export function SkeletonBlock({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`site-skeleton ${className}`} />
}

/** Placeholder cards (list items) shown while a list section loads. Render inside a <ul>. */
export function SkeletonCards({ count, className = "" }: { count: number; className?: string }) {
  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <li key={i} aria-hidden="true" className={`border border-line p-6 lg:p-8 space-y-4 ${className}`}>
          <SkeletonBlock className="h-5 w-2/5" />
          <SkeletonBlock className="h-3 w-full" />
          <SkeletonBlock className="h-3 w-11/12" />
          <SkeletonBlock className="h-3 w-3/5" />
        </li>
      ))}
    </>
  )
}

export const SECTION_SHELL = "scroll-mt-20 px-5 lg:px-20 py-20 lg:py-24 bg-surface"
/** Shell for a section that shares a row with another (the parent supplies side padding). */
export const PAIRED_SHELL = "scroll-mt-20 py-20 lg:py-24 bg-surface"
