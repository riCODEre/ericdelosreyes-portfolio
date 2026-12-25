"use client"

import { useState } from "react"
import type { WorkExp } from "@/app/type"
import { isValidUrl } from "../../services"
import { focusFirstError, useFocusWhenRendered, useListEditor, useUnsavedChanges, type ListRow } from "../hooks"
import type { EditorProps } from "../type"
import Nav from "./nav"
import ConfirmDialog from "./confirm-dialog"
import { AddButton, ChipInput, EmptyState, ItemCard, LoadErrorState, LoadingState, TextAreaInput, TextInput } from "./components"

type Row = ListRow<WorkExp>

const EMPTY_EXPERIENCE: WorkExp = {
    id: 0,
    tag: "",
    link: "",
    position: "",
    date: "",
    company: "",
    desc: [],
    skill: [],
}

const fieldId = (field: string, key: string) => `exp-${field}-${key}`

function validate(rows: Row[]): Record<string, string> {
    const errors: Record<string, string> = {}
    const tagCounts = new Map<string, number>()
    rows.forEach((row) => {
        const tag = row.tag.trim().toLowerCase()
        if (tag) tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1)
    })
    rows.forEach((row) => {
        if (!row.position.trim()) errors[fieldId("position", row._key)] = "Enter the position."
        if (!row.company.trim()) errors[fieldId("company", row._key)] = "Enter the company."
        const tag = row.tag.trim().toLowerCase()
        if (!tag) errors[fieldId("tag", row._key)] = "Enter a short tag."
        else if ((tagCounts.get(tag) ?? 0) > 1) errors[fieldId("tag", row._key)] = "Each job needs a different tag."
        if (!row.link.trim()) errors[fieldId("link", row._key)] = "Enter the logo link."
        else if (!isValidUrl(row.link)) errors[fieldId("link", row._key)] = "Enter a full link starting with https://."
    })
    return errors
}

export default function Experience({ onDirtyChange }: EditorProps){
    const editor = useListEditor<WorkExp>({
        path: "/exp/",
        noun: "experiences",
        toPayload: (row, index) => ({
            tag: row.tag.trim(),
            link: row.link.trim(),
            position: row.position,
            date: row.date,
            company: row.company,
            // One bullet per non-empty line.
            desc: row.desc.map((line) => line.trim()).filter(Boolean),
            skill: row.skill,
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
        const key = editor.addDraft(EMPTY_EXPERIENCE)
        focusWhenRendered(fieldId("position", key))
    }

    return (
        <div>
            <Nav
                title="Experience"
                onClickSave={handleSave}
                saveStatus={editor.saveStatus}
                errorMessage={editor.errorMessage}
                isDirty={editor.isDirty}
                canSave={!editor.loading && !editor.loadError}
            />
            <main className="space-y-5 p-5 lg:p-8">
                {editor.loading ? (
                    <LoadingState text="Loading experience…" />
                ) : editor.loadError ? (
                    <LoadErrorState message={editor.loadError} onRetry={editor.reload} />
                ) : (
                    <>
                        {editor.rows.length === 0 && <EmptyState text="No work experience yet." />}
                        {editor.rows.map((row, index) => (
                            <ItemCard
                                key={row._key}
                                index={index}
                                total={editor.rows.length}
                                title={[row.position, row.company].filter((v) => v.trim()).join(" at ")}
                                noun="experience"
                                isDraft={!row.id}
                                onMove={(direction) => editor.move(index, direction)}
                                onDelete={() => setPendingDelete(row)}
                            >
                                <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                                    <TextInput id={fieldId("position", row._key)} label="Position" required value={row.position} onChange={(position) => editor.update(row._key, { position })} error={errors[fieldId("position", row._key)]} />
                                    <TextInput id={fieldId("company", row._key)} label="Company" required value={row.company} onChange={(company) => editor.update(row._key, { company })} error={errors[fieldId("company", row._key)]} />
                                    <TextInput id={fieldId("date", row._key)} label="Dates" info="Shown exactly as written, for example April 2026 - Present." value={row.date} onChange={(date) => editor.update(row._key, { date })} />
                                    <TextInput id={fieldId("tag", row._key)} label="Tag" required info="Short unique name the site uses to switch between jobs, for example viro." value={row.tag} onChange={(tag) => editor.update(row._key, { tag })} error={errors[fieldId("tag", row._key)]} />
                                </div>
                                <TextInput id={fieldId("link", row._key)} type="url" label="Company logo link" required info="Full image link. Visitors click the logo on the site to open this job." value={row.link} onChange={(link) => editor.update(row._key, { link })} error={errors[fieldId("link", row._key)]} />
                                <TextAreaInput
                                    id={fieldId("desc", row._key)}
                                    label="Responsibilities"
                                    info="Each line becomes one bullet point on the site. Empty lines are ignored."
                                    value={row.desc.join("\n")}
                                    onChange={(value) => editor.update(row._key, { desc: value.split("\n") })}
                                />
                                <ChipInput id={fieldId("skills", row._key)} label="Skills used" values={row.skill} onChange={(skill) => editor.update(row._key, { skill })} />
                            </ItemCard>
                        ))}
                        <AddButton label="Add experience" onClick={handleAdd} />
                    </>
                )}
            </main>
            <ConfirmDialog
                open={pendingDelete !== null}
                title={pendingDelete?.id ? "Delete experience" : "Discard new experience"}
                message={pendingDelete?.id
                    ? "This removes the job from the live site right away. It cannot be undone."
                    : "This entry was never saved. It will be discarded."}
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
