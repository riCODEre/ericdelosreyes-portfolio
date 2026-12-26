'use client'
import type { ReactNode } from "react"
import { AlertCircle, Check, Loader2, Save } from "lucide-react"
import type { SaveStatus } from "../lib/types"
import { primaryButton } from "./ui"

type SaveBarProps = {
  title: string
  onSave: () => void
  saveStatus: SaveStatus
  errorMessage?: string
  isDirty: boolean
  /** False when the section failed to load: saving would act on missing data. */
  canSave?: boolean
}

function statusLine(saveStatus: SaveStatus, isDirty: boolean, errorMessage?: string): ReactNode {
  if (saveStatus === "saving") {
    return (
      <span className="flex items-center gap-1.5 text-muted">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        Saving…
      </span>
    )
  }
  if (saveStatus === "error") {
    return (
      <span className="flex items-start gap-1.5 text-danger">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{errorMessage || "Save failed. Try again."}</span>
      </span>
    )
  }
  if (isDirty) return <span className="text-warning">Unsaved changes</span>
  if (saveStatus === "success") {
    return (
      <span className="flex items-center gap-1.5 text-success">
        <Check className="h-4 w-4" aria-hidden="true" />
        Saved
      </span>
    )
  }
  return null
}

/** Sticky bar on every editor: the section's title (the page heading), its one save status, and Save. */
export default function SaveBar({ title, onSave, saveStatus, errorMessage, isDirty, canSave = true }: SaveBarProps) {
  const isSaving = saveStatus === "saving"
  return (
    <header className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-accent/20 bg-surface px-5 py-4 lg:flex-nowrap lg:px-8">
      <h1 className="text-xl font-bold text-ink">{title}</h1>
      {/* Mobile: the status drops to its own line under the title and Save. */}
      <div role="status" aria-live="polite" className="order-3 w-full text-sm lg:order-2 lg:ml-auto lg:w-auto lg:max-w-md">
        {statusLine(saveStatus, isDirty, errorMessage)}
      </div>
      <button
        type="button"
        onClick={onSave}
        disabled={isSaving || !canSave || !isDirty}
        aria-busy={isSaving}
        className={`${primaryButton} order-2 lg:order-3`}
      >
        {isSaving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Save className="h-4 w-4" aria-hidden="true" />}
        <span>{isSaving ? "Saving…" : "Save"}</span>
      </button>
    </header>
  )
}
