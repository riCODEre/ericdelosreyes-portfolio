"use client"

import { Save, Loader2, Check, AlertCircle } from "lucide-react"
import { NavProps } from "../type"
import { primaryButton, useAdminTheme } from "./components"

// Sticky save bar shared by every editor: section title, save state, Save.
export default function Nav({ title, onClickSave, saveStatus, errorMessage, isDirty, canSave = true }: NavProps){
    const t = useAdminTheme()
    const isSaving = saveStatus === "saving"

    let status: React.ReactNode = null
    if (isSaving) {
        status = (
            <span className={`flex items-center gap-1.5 ${t.muted}`}>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Saving…
            </span>
        )
    } else if (saveStatus === "error") {
        status = (
            <span className="flex items-start gap-1.5 text-red-500">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{errorMessage || "Save failed. Try again."}</span>
            </span>
        )
    } else if (isDirty) {
        status = <span className="text-amber-500">Unsaved changes</span>
    } else if (saveStatus === "success") {
        status = (
            <span className="flex items-center gap-1.5 text-green-500">
                <Check className="h-4 w-4" aria-hidden="true" />
                Saved
            </span>
        )
    }

    return (
        <header className={`sticky top-0 z-10 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-cyan-500/20 px-5 py-4 lg:flex-nowrap lg:px-8 ${t.surface}`}>
            <h2 className={`text-xl font-bold ${t.heading}`}>{title}</h2>
            {/* Mobile: status drops to its own line under the title and Save. */}
            <div role="status" aria-live="polite" className="order-3 w-full text-sm lg:order-2 lg:ml-auto lg:w-auto lg:max-w-md">
                {status}
            </div>
            <button
                type="button"
                onClick={onClickSave}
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
