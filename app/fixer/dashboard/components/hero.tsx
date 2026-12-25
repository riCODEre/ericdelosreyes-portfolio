"use client"

import { useCallback, useEffect, useState } from "react"
import type { Hero } from "@/app/type"
import { apiClient } from "@/app/services"
import { describeApiError, isNotFound, isValidEmail, isValidUrl } from "../../services"
import { focusFirstError, useSaveStatus, useUnsavedChanges } from "../hooks"
import type { EditorProps } from "../type"
import Nav from "./nav"
import { EmptyState, LoadErrorState, LoadingState, TextAreaInput, TextInput } from "./components"

type HeroForm = {
    greeting: string
    subtitle: string
    description: string
    expStart: string
    email: string
    profile: string
    imageBG: string
}

const EMPTY_FORM: HeroForm = {
    greeting: "",
    subtitle: "",
    description: "",
    expStart: "",
    email: "",
    profile: "",
    imageBG: "",
}

const FIELD_IDS: Record<keyof HeroForm, string> = {
    greeting: "hero-greeting",
    subtitle: "hero-subtitle",
    description: "hero-description",
    expStart: "hero-exp-start",
    email: "hero-email",
    profile: "hero-profile",
    imageBG: "hero-image-bg",
}

function toForm(hero: Hero): HeroForm {
    return {
        greeting: hero.greeting ?? "",
        subtitle: hero.subtitle ?? "",
        description: hero.description ?? "",
        expStart: hero.expStart ?? "",
        email: hero.email ?? "",
        profile: hero.profile ?? "",
        imageBG: hero.imageBG ?? "",
    }
}

function validate(form: HeroForm): Record<string, string> {
    const errors: Record<string, string> = {}
    if (!form.greeting.trim()) errors[FIELD_IDS.greeting] = "Enter a greeting."
    if (!form.subtitle.trim()) errors[FIELD_IDS.subtitle] = "Enter a subtitle."
    if (!form.expStart) errors[FIELD_IDS.expStart] = "Pick the date you started working."
    if (!form.email.trim()) errors[FIELD_IDS.email] = "Enter a contact email."
    else if (!isValidEmail(form.email)) errors[FIELD_IDS.email] = "Enter a valid email, e.g. name@example.com."
    if (!isValidUrl(form.profile)) errors[FIELD_IDS.profile] = "Enter a full link starting with https://."
    if (!isValidUrl(form.imageBG)) errors[FIELD_IDS.imageBG] = "Enter a full link starting with https://."
    return errors
}

export default function HeroEditor({ onDirtyChange }: EditorProps){
    // The saved record; undefined means no hero row exists yet (GET returned 404).
    const [heroData, setHeroData] = useState<Hero>()
    const [form, setForm] = useState<HeroForm>(EMPTY_FORM)
    const [loading, setLoading] = useState<boolean>(true)
    const [loadError, setLoadError] = useState<string>("")
    const [showErrors, setShowErrors] = useState<boolean>(false)
    const [isSubmitting, setIsSubmitting] = useState<boolean>(false)
    const status = useSaveStatus()

    const load = useCallback(async () => {
        setLoading(true)
        setLoadError("")
        try {
            const response = await apiClient.get<Hero>("/hero/")
            setHeroData(response.data)
            setForm(toForm(response.data))
        } catch (error) {
            if (isNotFound(error)) {
                setHeroData(undefined)
            } else {
                // Any other failure blocks saving: creating a hero here would hit
                // the API's 409, and a PUT would overwrite fields we never loaded.
                console.error("Error fetching hero data:", error)
                setLoadError(describeApiError(error, "Could not load hero data."))
            }
        } finally {
            setLoading(false)
        }
    }, [])

    useEffect(() => {
        void load()
    }, [load])

    // Compared against the last loaded/saved record, so edits typed during a save stay unsaved.
    const baseline = heroData ? toForm(heroData) : EMPTY_FORM
    const isDirty = (Object.keys(form) as (keyof HeroForm)[]).some((key) => form[key] !== baseline[key])
    useUnsavedChanges(isDirty, onDirtyChange)

    const errors = showErrors ? validate(form) : {}
    const setField = (key: keyof HeroForm) => (value: string) => setForm((prev) => ({ ...prev, [key]: value }))

    const handleSave = async () => {
        if (isSubmitting || loading || loadError) return

        const validationErrors = validate(form)
        if (Object.keys(validationErrors).length > 0) {
            setShowErrors(true)
            status.fail("Fix the highlighted fields before saving.")
            focusFirstError(validationErrors)
            return
        }

        setIsSubmitting(true)
        status.saving()
        const submitted = form
        try {
            const payload = {
                ...submitted,
                email: submitted.email.trim(),
                // About is edited in its own section; send back what is stored.
                about: heroData?.about ?? "",
            }
            // POST only when the GET returned a real 404 (no hero row yet).
            const response = heroData?.id
                ? await apiClient.put<Hero>(`/hero/${heroData.id}`, payload)
                : await apiClient.post<Hero>("/hero/", payload)

            setHeroData(response.data)
            // Show the trimmed email unless it was edited again during the save.
            setForm((current) => (current.email === submitted.email ? { ...current, email: response.data.email } : current))
            setShowErrors(false)
            status.succeed()
        } catch (error) {
            console.error("Error saving hero data:", error)
            status.fail(describeApiError(error, "Error saving hero data. Please try again."))
        } finally {
            setIsSubmitting(false)
        }
    }

    return (
        <div>
            <Nav
                title="Hero"
                onClickSave={handleSave}
                saveStatus={status.saveStatus}
                errorMessage={status.errorMessage}
                isDirty={isDirty}
                canSave={!loading && !loadError}
            />
            <main className="space-y-5 p-5 lg:p-8">
                {loading ? (
                    <LoadingState text="Loading hero…" />
                ) : loadError ? (
                    <LoadErrorState message={loadError} onRetry={load} />
                ) : (
                    <>
                        {!heroData && <EmptyState text="The hero section has not been set up yet. Fill in the fields and save to publish it." />}
                        <div className="max-w-4xl space-y-5">
                            <TextInput
                                id={FIELD_IDS.greeting}
                                label="Greeting"
                                required
                                info="Typed out letter by letter at the top of the home page."
                                value={form.greeting}
                                onChange={setField("greeting")}
                                error={errors[FIELD_IDS.greeting]}
                            />
                            <TextInput
                                id={FIELD_IDS.subtitle}
                                label="Subtitle"
                                required
                                info="Shown just above the greeting."
                                value={form.subtitle}
                                onChange={setField("subtitle")}
                                error={errors[FIELD_IDS.subtitle]}
                            />
                            <TextAreaInput
                                id={FIELD_IDS.description}
                                label="Description"
                                info="Shown under the greeting."
                                value={form.description}
                                onChange={setField("description")}
                            />
                            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                                <TextInput
                                    id={FIELD_IDS.expStart}
                                    type="date"
                                    label="Career start date"
                                    required
                                    info="Used to work out the years of experience shown on the site."
                                    value={form.expStart}
                                    onChange={setField("expStart")}
                                    error={errors[FIELD_IDS.expStart]}
                                />
                                <TextInput
                                    id={FIELD_IDS.email}
                                    type="email"
                                    label="Contact email"
                                    required
                                    autoComplete="email"
                                    info="The Contact button on the site opens an email draft to this address."
                                    value={form.email}
                                    onChange={setField("email")}
                                    error={errors[FIELD_IDS.email]}
                                />
                                <TextInput
                                    id={FIELD_IDS.profile}
                                    type="url"
                                    label="Profile photo link"
                                    info="Full image link, for example from Cloudinary."
                                    value={form.profile}
                                    onChange={setField("profile")}
                                    error={errors[FIELD_IDS.profile]}
                                />
                                <TextInput
                                    id={FIELD_IDS.imageBG}
                                    type="url"
                                    label="Background image link"
                                    info="Full image link for the large image behind the hero."
                                    value={form.imageBG}
                                    onChange={setField("imageBG")}
                                    error={errors[FIELD_IDS.imageBG]}
                                />
                            </div>
                        </div>
                    </>
                )}
            </main>
        </div>
    )
}
