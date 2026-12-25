"use client"

import { useState } from "react"
import type { Project } from "@/app/type"
import { isValidUrl } from "../../services"
import { focusFirstError, useFocusWhenRendered, useListEditor, useUnsavedChanges, type ListRow } from "../hooks"
import type { EditorProps } from "../type"
import Nav from "./nav"
import ConfirmDialog from "./confirm-dialog"
import { AddButton, ChipInput, EmptyState, ItemCard, LoadErrorState, LoadingState, TextAreaInput, TextInput } from "./components"

type Row = ListRow<Project>

const EMPTY_PROJECT: Project = { id: 0, title: "", type: "", desc: "", link: "", skill: [] }
const TYPE_OPTIONS_ID = "project-type-options"

const fieldId = (field: string, key: string) => `proj-${field}-${key}`

function validate(rows: Row[]): Record<string, string> {
    const errors: Record<string, string> = {}
    rows.forEach((row) => {
        if (!row.title.trim()) errors[fieldId("title", row._key)] = "Enter a project title."
        if (!isValidUrl(row.link)) errors[fieldId("link", row._key)] = "Enter a full link starting with https://."
    })
    return errors
}

export default function Projects({ onDirtyChange }: EditorProps){
    const editor = useListEditor<Project>({
        path: "/projects/",
        noun: "projects",
        toPayload: (row, index) => ({
            title: row.title.trim(),
            type: row.type.trim(),
            desc: row.desc,
            link: row.link.trim(),
            skill: row.skill,
            sortOrder: index,
        }),
    })
    const [showErrors, setShowErrors] = useState<boolean>(false)
    const [pendingDelete, setPendingDelete] = useState<Row | null>(null)
    const focusWhenRendered = useFocusWhenRendered()
    useUnsavedChanges(editor.isDirty, onDirtyChange)

    const errors = showErrors ? validate(editor.rows) : {}
    // Suggest the labels already in use so cards stay consistent (Work, Personal, School…).
    const typeOptions = Array.from(new Set(editor.rows.map((row) => row.type.trim()).filter(Boolean)))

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
        const key = editor.addDraft(EMPTY_PROJECT)
        focusWhenRendered(fieldId("title", key))
    }

    return (
        <div>
            <Nav
                title="Projects"
                onClickSave={handleSave}
                saveStatus={editor.saveStatus}
                errorMessage={editor.errorMessage}
                isDirty={editor.isDirty}
                canSave={!editor.loading && !editor.loadError}
            />
            <main className="space-y-5 p-5 lg:p-8">
                {editor.loading ? (
                    <LoadingState text="Loading projects…" />
                ) : editor.loadError ? (
                    <LoadErrorState message={editor.loadError} onRetry={editor.reload} />
                ) : (
                    <>
                        <datalist id={TYPE_OPTIONS_ID}>
                            {typeOptions.map((option) => <option key={option} value={option} />)}
                        </datalist>
                        {editor.rows.length === 0 && <EmptyState text="No projects yet." />}
                        {editor.rows.map((row, index) => (
                            <ItemCard
                                key={row._key}
                                index={index}
                                total={editor.rows.length}
                                title={row.title}
                                noun="project"
                                isDraft={!row.id}
                                onMove={(direction) => editor.move(index, direction)}
                                onDelete={() => setPendingDelete(row)}
                            >
                                <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                                    <TextInput id={fieldId("title", row._key)} label="Title" required value={row.title} onChange={(title) => editor.update(row._key, { title })} error={errors[fieldId("title", row._key)]} />
                                    <TextInput id={fieldId("type", row._key)} label="Type" list={TYPE_OPTIONS_ID} info="Short label on the project card, for example Work, Personal or School." value={row.type} onChange={(type) => editor.update(row._key, { type })} />
                                </div>
                                <TextInput id={fieldId("link", row._key)} type="url" label="Project link" info="Opens in a new tab when a visitor clicks the project." value={row.link} onChange={(link) => editor.update(row._key, { link })} error={errors[fieldId("link", row._key)]} />
                                <TextAreaInput id={fieldId("desc", row._key)} label="Description" value={row.desc} onChange={(desc) => editor.update(row._key, { desc })} />
                                <ChipInput id={fieldId("skills", row._key)} label="Skills used" values={row.skill} onChange={(skill) => editor.update(row._key, { skill })} />
                            </ItemCard>
                        ))}
                        <AddButton label="Add project" onClick={handleAdd} />
                    </>
                )}
            </main>
            <ConfirmDialog
                open={pendingDelete !== null}
                title={pendingDelete?.id ? "Delete project" : "Discard new project"}
                message={pendingDelete?.id
                    ? "This removes the project from the live site right away. It cannot be undone."
                    : "This project was never saved. It will be discarded."}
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
