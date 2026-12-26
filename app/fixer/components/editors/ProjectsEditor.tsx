'use client'
import { projectsApi } from "@/lib/api/admin"
import type { Project } from "@/lib/types/content"
import type { EditorProps, FieldErrors } from "../../lib/types"
import type { ListRow } from "../../lib/useListEditor"
import { MESSAGES, isValidUrl } from "../../lib/validation"
import { ChipInput, TextAreaInput, TextInput } from "../Fields"
import ListEditor from "../ListEditor"

type Row = ListRow<Project>

const TYPE_OPTIONS_ID = "project-type-options"

function validate(rows: Row[], fieldId: (field: string, key: string) => string): FieldErrors {
  const errors: FieldErrors = {}
  rows.forEach((row) => {
    if (!row.title.trim()) errors[fieldId("title", row._key)] = "Enter a project title."
    if (!isValidUrl(row.link)) errors[fieldId("link", row._key)] = MESSAGES.fullLink
  })
  return errors
}

/** The type labels already in use, suggested so cards stay consistent (Work, Personal, School…). */
function TypeOptions({ rows }: { rows: Row[] }) {
  const options = Array.from(new Set(rows.map((row) => row.type.trim()).filter(Boolean)))
  return (
    <datalist id={TYPE_OPTIONS_ID}>
      {options.map((option) => <option key={option} value={option} />)}
    </datalist>
  )
}

export default function ProjectsEditor({ onDirtyChange }: EditorProps) {
  return (
    <ListEditor<Project>
      onDirtyChange={onDirtyChange}
      title="Projects"
      noun={{ one: "project", many: "projects" }}
      resource={projectsApi}
      toPayload={(row, index) => ({
        title: row.title.trim(),
        type: row.type.trim(),
        desc: row.desc,
        link: row.link.trim(),
        skill: row.skill,
        sortOrder: index,
      })}
      idPrefix="proj"
      newRow={() => ({ title: "", type: "", desc: "", link: "", skill: [] })}
      firstField="title"
      validate={validate}
      rowTitle={(row) => row.title}
      searchLabel="Find a project"
      searchText={(row) => [row.title, row.type, row.desc, ...row.skill].join(" ")}
      filter={{ label: "Project type", valueOf: (row) => row.type.trim() }}
      deleteMessage="This removes the project from the live site right away. It cannot be undone."
      renderFields={(row, field) => (
        <>
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <TextInput id={field.id("title")} label="Title" required value={row.title} onChange={(title) => field.update({ title })} error={field.error("title")} />
            <TextInput id={field.id("type")} label="Type" list={TYPE_OPTIONS_ID} info="Short label on the project card, for example Work, Personal or School." value={row.type} onChange={(type) => field.update({ type })} />
          </div>
          <TextInput id={field.id("link")} type="url" label="Project link" info="Opens in a new tab when a visitor clicks the project." value={row.link} onChange={(link) => field.update({ link })} error={field.error("link")} />
          <TextAreaInput id={field.id("desc")} label="Description" value={row.desc} onChange={(desc) => field.update({ desc })} />
          <ChipInput id={field.id("skills")} label="Skills used" values={row.skill} onChange={(skill) => field.update({ skill })} />
        </>
      )}
      extra={(rows) => <TypeOptions rows={rows} />}
    />
  )
}
