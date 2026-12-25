"use client"

import { useEffect, useRef } from "react"
import { AlertTriangle } from "lucide-react"
import { destructiveButton, secondaryButton, useAdminTheme } from "./components"

type ConfirmDialogProps = {
    open: boolean
    title: string
    message: string
    confirmLabel?: string
    cancelLabel?: string
    onConfirm: () => void
    onCancel: () => void
}

// The only confirmation pattern in the admin: a modal, never inline in a card.
export default function ConfirmDialog({ open, title, message, confirmLabel = "Delete", cancelLabel = "Cancel", onConfirm, onCancel }: ConfirmDialogProps){
    const t = useAdminTheme()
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
        // Safe default: focus Cancel so Enter does not confirm by accident.
        cancelRef.current?.focus()

        function handleKey(e: KeyboardEvent){
            if (e.key === "Escape") {
                onCancelRef.current()
                return
            }
            // Keep Tab inside the dialog.
            if (e.key === "Tab" && dialogRef.current) {
                const focusable = dialogRef.current.querySelectorAll<HTMLElement>("button")
                const first = focusable[0]
                const last = focusable[focusable.length - 1]
                if (e.shiftKey && document.activeElement === first) {
                    e.preventDefault()
                    last.focus()
                } else if (!e.shiftKey && document.activeElement === last) {
                    e.preventDefault()
                    first.focus()
                }
            }
        }
        window.addEventListener("keydown", handleKey)
        return () => {
            window.removeEventListener("keydown", handleKey)
            previouslyFocused?.focus?.()
        }
    }, [open])

    if (!open) return null

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={onCancel}>
            <div
                ref={dialogRef}
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="confirm-dialog-title"
                aria-describedby="confirm-dialog-message"
                className={`${t.surface} ${t.heading} w-full max-w-sm rounded-xl border border-red-500/30 p-6 space-y-4 shadow-xl`}
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-center gap-2 text-red-500">
                    <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                    <h3 id="confirm-dialog-title" className="font-mono font-bold">{title}</h3>
                </div>
                <p id="confirm-dialog-message" className={`text-sm ${t.muted}`}>{message}</p>
                <div className="flex justify-end gap-3 pt-2">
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
