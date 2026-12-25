"use client"

import { useState } from "react"
import type { Recommendation } from "@/app/type"
import { focusFirstError, useFocusWhenRendered, useListEditor, useUnsavedChanges, type ListRow } from "../hooks"
import type { EditorProps } from "../type"
import Nav from "./nav"
import ConfirmDialog from "./confirm-dialog"
import { AddButton, EmptyState, ItemCard, LoadErrorState, LoadingState, TextAreaInput, TextInput } from "./components"

type Row = ListRow<Recommendation>

const fieldId = (field: string, key: string) => `recs-${field}-${key}`

function validate(rows: Row[]): Record<string, string> {
    const errors: Record<string, string> = {}
    rows.forEach((row) => {
        if (!row.name.trim()) errors[fieldId("name", row._key)] = "Enter the person's name."
        if (!row.remark.trim()) errors[fieldId("remark", row._key)] = "Enter the recommendation text."
    })
    return errors
}

export default function Recommendations({ onDirtyChange }: EditorProps){
    const editor = useListEditor<Recommendation>({
        path: "/recommendations/",
        noun: "recommendations",
        toPayload: (row, index) => ({
            name: row.name.trim(),
            positionCompany: row.positionCompany.trim(),
            remark: row.remark,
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
        const key = editor.addDraft({ name: "", positionCompany: "", remark: "" })
        focusWhenRendered(fieldId("name", key))
    }

    return (
        <div>
            <Nav
                title="Recommendations"
                onClickSave={handleSave}
                saveStatus={editor.saveStatus}
                errorMessage={editor.errorMessage}
                isDirty={editor.isDirty}
                canSave={!editor.loading && !editor.loadError}
            />
            <main className="space-y-5 p-5 lg:p-8">
                {editor.loading ? (
                    <LoadingState text="Loading recommendations…" />
                ) : editor.loadError ? (
                    <LoadErrorState message={editor.loadError} onRetry={editor.reload} />
                ) : (
                    <>
                        {editor.rows.length === 0 && <EmptyState text="No recommendations yet." />}
                        {editor.rows.map((row, index) => (
                            <ItemCard
                                key={row._key}
                                index={index}
                                total={editor.rows.length}
                                title={row.name}
                                noun="recommendation"
                                isDraft={!row.id}
                                onMove={(direction) => editor.move(index, direction)}
                                onDelete={() => setPendingDelete(row)}
                            >
                                <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                                    <TextInput id={fieldId("name", row._key)} label="Name" required value={row.name} onChange={(name) => editor.update(row._key, { name })} error={errors[fieldId("name", row._key)]} />
                                    <TextInput id={fieldId("role", row._key)} label="Role and company" info="Shown under the name, for example IT Solutions Manager @ Aboitiz Foods." value={row.positionCompany} onChange={(positionCompany) => editor.update(row._key, { positionCompany })} />
                                </div>
                                <TextAreaInput id={fieldId("remark", row._key)} label="Recommendation" required value={row.remark} onChange={(remark) => editor.update(row._key, { remark })} error={errors[fieldId("remark", row._key)]} />
                            </ItemCard>
                        ))}
                        <AddButton label="Add recommendation" onClick={handleAdd} />
                    </>
                )}
            </main>
            <ConfirmDialog
                open={pendingDelete !== null}
                title={pendingDelete?.id ? "Delete recommendation" : "Discard new recommendation"}
                message={pendingDelete?.id
                    ? "This removes the recommendation from the live site right away. It cannot be undone."
                    : "This recommendation was never saved. It will be discarded."}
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
