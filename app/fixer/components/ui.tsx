import type { ReactNode } from "react"
import { ArrowDown, ArrowUp, Loader2, Plus, RotateCw, Trash } from "lucide-react"

/*
 * Admin building blocks. Colours come from the theme tokens in app/globals.css
 * (surface, ink, muted, line, accent, danger…), so light and dark need no JS.
 */

/** One focus ring for every control. */
export const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"

/** One primary, one secondary, one destructive button style. */
export const primaryButton = `btn-primary inline-flex items-center justify-center gap-2 rounded-lg px-5 py-2 text-sm font-medium text-black disabled:opacity-60 ${focusRing}`
export const secondaryButton = `inline-flex items-center justify-center gap-2 rounded-lg border border-accent/40 px-4 py-2 text-sm text-accent hover:bg-accent/10 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${focusRing}`
export const destructiveButton = `inline-flex items-center justify-center gap-2 rounded-lg bg-danger px-4 py-2 text-sm font-medium text-surface hover:opacity-90 cursor-pointer ${focusRing}`
const iconButton = `inline-flex h-9 w-9 items-center justify-center rounded-md cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 ${focusRing}`

/** Page body under the save bar. */
export const EDITOR_BODY = "space-y-5 p-5 lg:p-8"

type ItemCardProps = {
  index: number
  total: number
  title: string
  noun: string
  isDraft?: boolean
  /** Leave out to hide the move buttons. */
  onMove?: (direction: "up" | "down") => void
  /** Why reordering is off right now (e.g. while a search hides other entries). */
  moveBlockedReason?: string
  onDelete: () => void
  children: ReactNode
}

/** One card per list entry: position, title, reorder and delete live in its header. */
export function ItemCard({ index, total, title, noun, isDraft, onMove, moveBlockedReason, onDelete, children }: ItemCardProps) {
  const name = title.trim() || `Untitled ${noun}`
  return (
    <section aria-label={`${noun} ${index + 1}: ${name}`} className="rounded-xl border border-accent/20 p-5 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="min-w-0 truncate text-base font-semibold text-ink">
          <span className="text-accent">#{index + 1}</span> {name}
          {isDraft && <span className="ml-2 text-xs font-normal text-muted">(not saved yet)</span>}
        </h2>
        <div className="flex shrink-0 items-center gap-1">
          {onMove && (
            <>
              <button
                type="button"
                className={`${iconButton} text-accent hover:bg-ink/10`}
                onClick={() => onMove("up")}
                disabled={index === 0 || Boolean(moveBlockedReason)}
                title={moveBlockedReason}
                aria-label={`Move ${name} up`}
              >
                <ArrowUp size={16} aria-hidden="true" />
              </button>
              <button
                type="button"
                className={`${iconButton} text-accent hover:bg-ink/10`}
                onClick={() => onMove("down")}
                disabled={index === total - 1 || Boolean(moveBlockedReason)}
                title={moveBlockedReason}
                aria-label={`Move ${name} down`}
              >
                <ArrowDown size={16} aria-hidden="true" />
              </button>
            </>
          )}
          <button
            type="button"
            className={`${iconButton} text-danger hover:bg-danger/10`}
            onClick={onDelete}
            aria-label={`Delete ${name}`}
          >
            <Trash size={16} aria-hidden="true" />
          </button>
        </div>
      </div>
      {children}
    </section>
  )
}

export function AddButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" className={secondaryButton} onClick={onClick}>
      <Plus size={15} aria-hidden="true" />
      <span>{label}</span>
    </button>
  )
}

export function LoadingState({ text }: { text: string }) {
  return (
    <p className="flex items-center gap-2 p-6 text-sm text-muted" role="status">
      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      {text}
    </p>
  )
}

export function LoadErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="flex flex-col gap-3 rounded-xl border border-danger/30 p-5 text-sm lg:flex-row lg:items-center lg:justify-between">
      <p className="text-danger">Could not load this section: {message}</p>
      <button type="button" className={secondaryButton} onClick={onRetry}>
        <RotateCw size={15} aria-hidden="true" />
        <span>Retry</span>
      </button>
    </div>
  )
}

export function EmptyState({ text }: { text: string }) {
  return <p className="rounded-xl border border-dashed border-accent/30 p-5 text-sm text-muted">{text}</p>
}
