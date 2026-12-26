'use client'
import { useCallback, useState } from "react"
import { heroApi } from "@/lib/api/admin"
import { describeApiError } from "@/lib/api/errors"
import type { Hero } from "@/lib/types/content"
import { focusFirstError, useSaveStatus, useUnsavedChanges } from "../../lib/editorHooks"
import type { EditorProps, FieldErrors } from "../../lib/types"
import { useHeroRecord } from "../../lib/useHeroRecord"
import { MESSAGES, isValidEmail, isValidUrl } from "../../lib/validation"
import { TextAreaInput, TextInput } from "../Fields"
import SaveBar from "../SaveBar"
import { EDITOR_BODY, EmptyState, LoadErrorState, LoadingState } from "../ui"

/** Everything on the hero row except the id and `about` (edited in its own section). */
type HeroForm = Omit<Hero, "id" | "about">

const EMPTY_FORM: HeroForm = {
  greeting: "",
  subtitle: "",
  description: "",
  expStart: "",
  email: "",
  profile: "",
  imageBG: "",
}

const FIELD_KEYS = Object.keys(EMPTY_FORM) as (keyof HeroForm)[]

const FIELD_IDS: Record<keyof HeroForm, string> = {
  greeting: "hero-greeting",
  subtitle: "hero-subtitle",
  description: "hero-description",
  expStart: "hero-exp-start",
  email: "hero-email",
  profile: "hero-profile",
  imageBG: "hero-image-bg",
}

function toForm(hero: Hero | undefined): HeroForm {
  if (!hero) return EMPTY_FORM
  return Object.fromEntries(FIELD_KEYS.map((key) => [key, hero[key] ?? ""])) as HeroForm
}

function validate(form: HeroForm): FieldErrors {
  const errors: FieldErrors = {}
  if (!form.greeting.trim()) errors[FIELD_IDS.greeting] = "Enter a greeting."
  if (!form.subtitle.trim()) errors[FIELD_IDS.subtitle] = "Enter a subtitle."
  if (!form.expStart) errors[FIELD_IDS.expStart] = "Pick the date you started working."
  if (!form.email.trim()) errors[FIELD_IDS.email] = "Enter a contact email."
  else if (!isValidEmail(form.email)) errors[FIELD_IDS.email] = "Enter a valid email, e.g. name@example.com."
  if (!isValidUrl(form.profile)) errors[FIELD_IDS.profile] = MESSAGES.fullLink
  if (!isValidUrl(form.imageBG)) errors[FIELD_IDS.imageBG] = MESSAGES.fullLink
  return errors
}

export default function HeroEditor({ onDirtyChange }: EditorProps) {
  const [form, setForm] = useState<HeroForm>(EMPTY_FORM)
  const [showErrors, setShowErrors] = useState<boolean>(false)
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false)
  const status = useSaveStatus()
  const fillForm = useCallback((hero: Hero | undefined) => setForm(toForm(hero)), [])
  // `hero` is the saved record; undefined means no hero row exists yet.
  const { hero, setHero, loading, loadError, reload } = useHeroRecord("Could not load hero data.", fillForm)

  // Compared against the last loaded/saved record, so edits typed during a save stay unsaved.
  const baseline = toForm(hero)
  const isDirty = FIELD_KEYS.some((key) => form[key] !== baseline[key])
  useUnsavedChanges(isDirty, onDirtyChange)

  const errors = showErrors ? validate(form) : {}
  const setField = (key: keyof HeroForm) => (value: string) => setForm((prev) => ({ ...prev, [key]: value }))

  const handleSave = async () => {
    if (isSubmitting || loading || loadError) return

    const validationErrors = validate(form)
    if (Object.keys(validationErrors).length > 0) {
      setShowErrors(true)
      status.fail(MESSAGES.fixFields)
      focusFirstError(validationErrors)
      return
    }

    setIsSubmitting(true)
    status.saving()
    const submitted = form
    try {
      // About is edited in its own section; send back what is stored.
      const payload = { ...submitted, email: submitted.email.trim(), about: hero?.about ?? "" }
      // Create only when the GET returned a real 404 (no hero row yet).
      const saved = hero?.id ? await heroApi.update(hero.id, payload) : await heroApi.create(payload)
      setHero(saved)
      // Show the trimmed email unless it was edited again during the save.
      setForm((current) => (current.email === submitted.email ? { ...current, email: saved.email } : current))
      setShowErrors(false)
      status.succeed()
    } catch (error) {
      status.fail(describeApiError(error, "Error saving hero data. Please try again."))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div>
      <SaveBar
        title="Hero"
        onSave={handleSave}
        saveStatus={status.saveStatus}
        errorMessage={status.errorMessage}
        isDirty={isDirty}
        canSave={!loading && !loadError}
      />
      <main className={EDITOR_BODY}>
        {loading ? (
          <LoadingState text="Loading hero…" />
        ) : loadError ? (
          <LoadErrorState message={loadError} onRetry={reload} />
        ) : (
          <>
            {!hero && <EmptyState text="The hero section has not been set up yet. Fill in the fields and save to publish it." />}
            <div className="max-w-4xl space-y-5">
              <TextInput id={FIELD_IDS.greeting} label="Greeting" required info="Typed out letter by letter at the top of the home page." value={form.greeting} onChange={setField("greeting")} error={errors[FIELD_IDS.greeting]} />
              <TextInput id={FIELD_IDS.subtitle} label="Subtitle" required info="Shown under the greeting as an npm install line." value={form.subtitle} onChange={setField("subtitle")} error={errors[FIELD_IDS.subtitle]} />
              <TextAreaInput id={FIELD_IDS.description} label="Description" info="The paragraph under the subtitle." value={form.description} onChange={setField("description")} />
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                <TextInput id={FIELD_IDS.expStart} type="date" label="Career start date" required info="Used to work out the years of experience shown on the site." value={form.expStart} onChange={setField("expStart")} error={errors[FIELD_IDS.expStart]} />
                <TextInput id={FIELD_IDS.email} type="email" label="Contact email" required autoComplete="email" info="The Contact button on the site opens an email draft to this address." value={form.email} onChange={setField("email")} error={errors[FIELD_IDS.email]} />
                <TextInput id={FIELD_IDS.profile} type="url" label="Profile photo link" info="Full image link, for example from Cloudinary." value={form.profile} onChange={setField("profile")} error={errors[FIELD_IDS.profile]} />
                <TextInput id={FIELD_IDS.imageBG} type="url" label="Background image link" info="Full image link for the large image behind the hero." value={form.imageBG} onChange={setField("imageBG")} error={errors[FIELD_IDS.imageBG]} />
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  )
}
