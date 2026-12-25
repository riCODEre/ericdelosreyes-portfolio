"use client"

import { useCallback, useEffect, useState } from "react"
import type { Hero } from "@/app/type"
import { apiClient } from "@/app/services"
import { describeApiError, isNotFound } from "../../services"
import { focusFirstError, useSaveStatus, useUnsavedChanges } from "../hooks"
import type { EditorProps } from "../type"
import Nav from "./nav"
import { EmptyState, LoadErrorState, LoadingState, TextAreaInput } from "./components"

const ABOUT_ID = "about-text"

export default function About({ onDirtyChange }: EditorProps){
    const [heroData, setHeroData] = useState<Hero>()
    const [about, setAbout] = useState<string>("")
    const [loading, setLoading] = useState<boolean>(true)
    const [loadError, setLoadError] = useState<string>("")
    const [heroMissing, setHeroMissing] = useState<boolean>(false)
    const [showErrors, setShowErrors] = useState<boolean>(false)
    const [isSubmitting, setIsSubmitting] = useState<boolean>(false)
    const status = useSaveStatus()

    const load = useCallback(async () => {
        setLoading(true)
        setLoadError("")
        setHeroMissing(false)
        try {
            const response = await apiClient.get<Hero>("/hero/")
            setHeroData(response.data)
            setAbout(response.data.about ?? "")
        } catch (error) {
            if (isNotFound(error)) {
                // About is stored on the hero row; it cannot exist without one.
                setHeroMissing(true)
            } else {
                console.error("Error fetching hero data:", error)
                setLoadError(describeApiError(error, "Could not load the about text."))
            }
        } finally {
            setLoading(false)
        }
    }, [])

    useEffect(() => {
        void load()
    }, [load])

    // Compared against the saved text, so edits typed during a save stay unsaved.
    const isDirty = Boolean(heroData) && about !== (heroData?.about ?? "")
    useUnsavedChanges(isDirty, onDirtyChange)

    const error = showErrors && !about.trim() ? "Enter the about text." : undefined

    const handleSave = async () => {
        if (isSubmitting || !heroData?.id) return

        if (!about.trim()) {
            setShowErrors(true)
            status.fail("Fix the highlighted fields before saving.")
            focusFirstError({ [ABOUT_ID]: "required" })
            return
        }

        setIsSubmitting(true)
        status.saving()
        try {
            const response = await apiClient.patch<Hero>(`/hero/${heroData.id}/about`, { about })
            setHeroData(response.data)
            setShowErrors(false)
            status.succeed()
        } catch (err) {
            console.error("Error saving about text:", err)
            status.fail(describeApiError(err, "Error saving the about text. Please try again."))
        } finally {
            setIsSubmitting(false)
        }
    }

    return (
        <div>
            <Nav
                title="About"
                onClickSave={handleSave}
                saveStatus={status.saveStatus}
                errorMessage={status.errorMessage}
                isDirty={isDirty}
                canSave={Boolean(heroData) && !loadError}
            />
            <main className="space-y-5 p-5 lg:p-8">
                {loading ? (
                    <LoadingState text="Loading about text…" />
                ) : loadError ? (
                    <LoadErrorState message={loadError} onRetry={load} />
                ) : heroMissing ? (
                    <EmptyState text="Set up the Hero section first. The about text is saved together with it." />
                ) : (
                    <div className="max-w-4xl">
                        <TextAreaInput
                            id={ABOUT_ID}
                            label="About text"
                            required
                            minRows={8}
                            info="Line breaks are kept on the site."
                            value={about}
                            onChange={setAbout}
                            error={error}
                        />
                    </div>
                )}
            </main>
        </div>
    )
}
