"use client"

import { useState } from "react"
import type { Cert } from "@/app/type"
import { isValidUrl } from "../../services"
import { focusFirstError, useFocusWhenRendered, useListEditor, useUnsavedChanges, type ListRow } from "../hooks"
import type { EditorProps } from "../type"
import Nav from "./nav"
import ConfirmDialog from "./confirm-dialog"
import { AddButton, EmptyState, ItemCard, LoadErrorState, LoadingState, TextInput } from "./components"

type Row = ListRow<Cert>

const MIN_CERT_YEAR = 1950
const maxCertYear = () => new Date().getFullYear() + 1

const fieldId = (field: string, key: string) => `cert-${field}-${key}`

function validate(rows: Row[]): Record<string, string> {
    const errors: Record<string, string> = {}
    const maxYear = maxCertYear()
    rows.forEach((row) => {
        if (!row.title.trim()) errors[fieldId("title", row._key)] = "Enter the certification name."
        if (!row.issuer.trim()) errors[fieldId("issuer", row._key)] = "Enter who issued it."
        const year = Number(row.year)
        if (!Number.isInteger(year) || year < MIN_CERT_YEAR || year > maxYear) {
            errors[fieldId("year", row._key)] = `Enter a year between ${MIN_CERT_YEAR} and ${maxYear}.`
        }
        if (!isValidUrl(row.link)) errors[fieldId("link", row._key)] = "Enter a full link starting with https://."
    })
    return errors
}

export default function Certifications({ onDirtyChange }: EditorProps){
    const editor = useListEditor<Cert>({
        path: "/certifications/",
        noun: "certifications",
        toPayload: (row, index) => ({
            title: row.title.trim(),
            issuer: row.issuer.trim(),
            year: Number(row.year),
            link: row.link.trim(),
            sortOrder: index,
        }),
    })
    const [showErrors, setShowErrors] = useState<boolean>(false)
    const [pendingDelete, setPendingDelete] = useState<Row | null>(null)
    const focusWhenRendered = useFocusWhenRendered()
    useUnsavedChanges(editor.isDirty, onDirtyChange)

    const errors = showErrors ? validate(editor.rows) : {}

    const handleSave = async () => {
        const validationErrors = validate(editor.rows)
        if (Object.keys(validationErrors).length > 0) {
            setShowErrors(true)
            editor.fail("Fix the highlighted fields before saving.")
            focusFirstError(validationErrors)
            return
        }
        if (await editor.save()) setShowErrors(false)
    }

    const handleAdd = () => {
        const key = editor.addDraft({ title: "", issuer: "", year: new Date().getFullYear(), link: "" })
        focusWhenRendered(fieldId("title", key))
    }

    return (
        <div>
            <Nav
                title="Certifications"
                onClickSave={handleSave}
                saveStatus={editor.saveStatus}
                errorMessage={editor.errorMessage}
                isDirty={editor.isDirty}
                canSave={!editor.loading && !editor.loadError}
            />
            <main className="space-y-5 p-5 lg:p-8">
                {editor.loading ? (
                    <LoadingState text="Loading certifications…" />
                ) : editor.loadError ? (
                    <LoadErrorState message={editor.loadError} onRetry={editor.reload} />
                ) : (
                    <>
                        {editor.rows.length === 0 && <EmptyState text="No certifications yet." />}
                        {editor.rows.map((row, index) => (
                            <ItemCard
                                key={row._key}
                                index={index}
                                total={editor.rows.length}
                                title={row.title}
                                noun="certification"
                                isDraft={!row.id}
                                onMove={(direction) => editor.move(index, direction)}
                                onDelete={() => setPendingDelete(row)}
                            >
                                <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                                    <TextInput id={fieldId("title", row._key)} label="Certification" required value={row.title} onChange={(title) => editor.update(row._key, { title })} error={errors[fieldId("title", row._key)]} />
                                    <TextInput id={fieldId("issuer", row._key)} label="Issued by" required value={row.issuer} onChange={(issuer) => editor.update(row._key, { issuer })} error={errors[fieldId("issuer", row._key)]} />
                                    <TextInput
                                        id={fieldId("year", row._key)}
                                        type="number"
                                        label="Year"
                                        required
                                        min={MIN_CERT_YEAR}
                                        max={maxCertYear()}
                                        value={row.year || ""}
                                        onChange={(value) => editor.update(row._key, { year: value === "" ? 0 : Number(value) })}
                                        error={errors[fieldId("year", row._key)]}
                                    />
                                    <TextInput id={fieldId("link", row._key)} type="url" label="Certificate link" info="Opens when a visitor clicks the certification." value={row.link} onChange={(link) => editor.update(row._key, { link })} error={errors[fieldId("link", row._key)]} />
                                </div>
                            </ItemCard>
                        ))}
                        <AddButton label="Add certification" onClick={handleAdd} />
                    </>
                )}
            </main>
            <ConfirmDialog
                open={pendingDelete !== null}
                title={pendingDelete?.id ? "Delete certification" : "Discard new certification"}
                message={pendingDelete?.id
                    ? "This removes the certification from the live site right away. It cannot be undone."
                    : "This certification was never saved. It will be discarded."}
                confirmLabel={pendingDelete?.id ? "Delete" : "Discard"}
                onConfirm={() => {
                    const key = pendingDelete?._key
                    setPendingDelete(null)
                    if (key) void editor.remove(key)
                }}
                onCancel={() => setPendingDelete(null)}
            />
        </div>
    )
}
