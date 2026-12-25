"use client"

import { useState } from "react"
import type { Skill } from "@/app/type"
import { focusFirstError, useFocusWhenRendered, useListEditor, useUnsavedChanges, type ListRow } from "../hooks"
import type { EditorProps } from "../type"
import Nav from "./nav"
import ConfirmDialog from "./confirm-dialog"
import { AddButton, ChipInput, EmptyState, ItemCard, LoadErrorState, LoadingState, TextInput } from "./components"

type SkillGroup = Skill & { id?: number }
type Row = ListRow<SkillGroup>

const EMPTY_GROUP: SkillGroup = { title: "", skillSet: [] }

const fieldId = (field: string, key: string) => `skills-${field}-${key}`

function validate(rows: Row[]): Record<string, string> {
    const errors: Record<string, string> = {}
    rows.forEach((row) => {
        if (!row.title.trim()) errors[fieldId("title", row._key)] = "Enter a group name."
    })
    return errors
}

export default function Skills({ onDirtyChange }: EditorProps){
    // The API has no sort order for skill groups, so they cannot be reordered here.
    const editor = useListEditor<SkillGroup>({
        path: "/skills/",
        noun: "skill groups",
        toPayload: (row) => ({ title: row.title.trim(), skillSet: row.skillSet }),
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
        const key = editor.addDraft(EMPTY_GROUP)
        focusWhenRendered(fieldId("title", key))
    }

    return (
        <div>
            <Nav
                title="Skills"
                onClickSave={handleSave}
                saveStatus={editor.saveStatus}
                errorMessage={editor.errorMessage}
                isDirty={editor.isDirty}
                canSave={!editor.loading && !editor.loadError}
            />
            <main className="space-y-5 p-5 lg:p-8">
                {editor.loading ? (
                    <LoadingState text="Loading skills…" />
                ) : editor.loadError ? (
                    <LoadErrorState message={editor.loadError} onRetry={editor.reload} />
                ) : (
                    <>
                        {editor.rows.length === 0 && <EmptyState text="No skill groups yet." />}
                        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                            {editor.rows.map((row, index) => (
                                <ItemCard
                                    key={row._key}
                                    index={index}
                                    total={editor.rows.length}
                                    title={row.title}
                                    noun="skill group"
                                    isDraft={!row.id}
                                    onDelete={() => setPendingDelete(row)}
                                >
                                    <TextInput id={fieldId("title", row._key)} label="Group name" required info="Heading for this group on the site, for example Frontend." value={row.title} onChange={(title) => editor.update(row._key, { title })} error={errors[fieldId("title", row._key)]} />
                                    <ChipInput id={fieldId("items", row._key)} label="Skills" values={row.skillSet} onChange={(skillSet) => editor.update(row._key, { skillSet })} />
                                </ItemCard>
                            ))}
                        </div>
                        <AddButton label="Add skill group" onClick={handleAdd} />
                    </>
                )}
            </main>
            <ConfirmDialog
                open={pendingDelete !== null}
                title={pendingDelete?.id ? "Delete skill group" : "Discard new skill group"}
                message={pendingDelete?.id
                    ? "This removes the group and all its skills from the live site right away. It cannot be undone."
                    : "This group was never saved. It will be discarded."}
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
