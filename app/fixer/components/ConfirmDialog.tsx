'use client'
import { useEffect, useId, useRef } from "react"
import { AlertTriangle } from "lucide-react"
import { destructiveButton, secondaryButton } from "./ui"

type ConfirmDialogProps = {
  open: boolean
  title: string
  message: string
  confirmLabel?: string
  cancelLabel?: string
  onConfirm: () => void
  onCancel: () => void
}

/**
 * The only confirmation pattern in the admin: a modal, never inline in a card.
 * Focus starts on Cancel (Enter never confirms by accident), Tab stays inside,
 * Escape or a click outside cancels, the page behind does not scroll, and
 * focus returns to the button that opened it.
 */
export default function ConfirmDialog({ open, title, message, confirmLabel = "Delete", cancelLabel = "Cancel", onConfirm, onCancel }: ConfirmDialogProps) {
  const titleId = useId()
  const messageId = useId()
  const cancelRef = useRef<HTMLButtonElement>(null)
  const dialogRef = useRef<HTMLDivElement>(null)
  // Latest onCancel without re-running the open/close effect on every parent render.
  const onCancelRef = useRef(onCancel)
  useEffect(() => {
    onCancelRef.current = onCancel
  })

  useEffect(() => {
    if (!open) return
    const previouslyFocused = document.activeElement as HTMLElement | null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    cancelRef.current?.focus()

    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onCancelRef.current()
        return
      }
      if (event.key === "Tab" && dialogRef.current) {
        const focusable = dialogRef.current.querySelectorAll<HTMLElement>("button")
        const first = focusable[0]
        const last = focusable[focusable.length - 1]
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first.focus()
        }
      }
    }
    window.addEventListener("keydown", handleKey)
    return () => {
      window.removeEventListener("keydown", handleKey)
      document.body.style.overflow = previousOverflow
      previouslyFocused?.focus?.()
    }
  }, [open])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCancel()
      }}
    >
      <div
        ref={dialogRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={messageId}
        className="w-full max-w-sm space-y-4 rounded-xl border border-danger/30 bg-surface p-6 text-ink shadow-xl"
      >
        <div className="flex items-center gap-2 text-danger">
          <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          <h2 id={titleId} className="font-mono font-bold">{title}</h2>
        </div>
        <p id={messageId} className="text-sm text-muted">{message}</p>
        <div className="flex flex-col-reverse gap-3 pt-2 lg:flex-row lg:justify-end">
          <button ref={cancelRef} type="button" onClick={onCancel} className={secondaryButton}>
            {cancelLabel}
          </button>
          <button type="button" onClick={onConfirm} className={destructiveButton}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
