'use client'
import { useCallback, useState } from "react"
import { heroApi } from "@/lib/api/admin"
import { describeApiError } from "@/lib/api/errors"
import type { Hero } from "@/lib/types/content"
import { focusFirstError, useSaveStatus, useUnsavedChanges } from "../../lib/editorHooks"
import type { EditorProps } from "../../lib/types"
import { useHeroRecord } from "../../lib/useHeroRecord"
import { MESSAGES } from "../../lib/validation"
import { TextAreaInput } from "../Fields"
import SaveBar from "../SaveBar"
import { EDITOR_BODY, EmptyState, LoadErrorState, LoadingState } from "../ui"

const ABOUT_ID = "about-text"

/** The about text is stored on the hero row, so it is saved with a PATCH to that row. */
export default function AboutEditor({ onDirtyChange }: EditorProps) {
  const [about, setAbout] = useState<string>("")
  const [showErrors, setShowErrors] = useState<boolean>(false)
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false)
  const status = useSaveStatus()
  const fillText = useCallback((hero: Hero | undefined) => setAbout(hero?.about ?? ""), [])
  const { hero, setHero, loading, loadError, reload } = useHeroRecord("Could not load the about text.", fillText)

  // Compared against the saved text, so edits typed during a save stay unsaved.
  const isDirty = Boolean(hero) && about !== (hero?.about ?? "")
  useUnsavedChanges(isDirty, onDirtyChange)

  const error = showErrors && !about.trim() ? "Enter the about text." : undefined

  const handleSave = async () => {
    if (isSubmitting || !hero?.id) return

    if (!about.trim()) {
      setShowErrors(true)
      status.fail(MESSAGES.fixFields)
      focusFirstError({ [ABOUT_ID]: "required" })
      return
    }

    setIsSubmitting(true)
    status.saving()
    try {
      setHero(await heroApi.updateAbout(hero.id, about))
      setShowErrors(false)
      status.succeed()
    } catch (saveError) {
      status.fail(describeApiError(saveError, "Error saving the about text. Please try again."))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div>
      <SaveBar
        title="About"
        onSave={handleSave}
        saveStatus={status.saveStatus}
        errorMessage={status.errorMessage}
        isDirty={isDirty}
        canSave={Boolean(hero) && !loadError}
      />
      <main className={EDITOR_BODY}>
        {loading ? (
          <LoadingState text="Loading about text…" />
        ) : loadError ? (
          <LoadErrorState message={loadError} onRetry={reload} />
        ) : !hero ? (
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
