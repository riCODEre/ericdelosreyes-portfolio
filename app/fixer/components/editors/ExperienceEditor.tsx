'use client'
import { experienceApi } from "@/lib/api/admin"
import type { WorkExp } from "@/lib/types/content"
import type { EditorProps, FieldErrors } from "../../lib/types"
import type { ListRow } from "../../lib/useListEditor"
import { MESSAGES, isValidUrl } from "../../lib/validation"
import { ChipInput, TextAreaInput, TextInput } from "../Fields"
import ListEditor from "../ListEditor"

type Row = ListRow<WorkExp>

function validate(rows: Row[], fieldId: (field: string, key: string) => string): FieldErrors {
  const errors: FieldErrors = {}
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
    else if (!isValidUrl(row.link)) errors[fieldId("link", row._key)] = MESSAGES.fullLink
  })
  return errors
}

export default function ExperienceEditor({ onDirtyChange }: EditorProps) {
  return (
    <ListEditor<WorkExp>
      onDirtyChange={onDirtyChange}
      title="Experience"
      noun={{ one: "experience", many: "experiences" }}
      resource={experienceApi}
      toPayload={(row, index) => ({
        tag: row.tag.trim(),
        link: row.link.trim(),
        position: row.position,
        date: row.date,
        company: row.company,
        // One bullet per non-empty line.
        desc: row.desc.map((line) => line.trim()).filter(Boolean),
        skill: row.skill,
        sortOrder: index,
      })}
      idPrefix="exp"
      newRow={() => ({ tag: "", link: "", position: "", date: "", company: "", desc: [], skill: [] })}
      firstField="position"
      validate={validate}
      rowTitle={(row) => [row.position, row.company].filter((value) => value.trim()).join(" at ")}
      searchLabel="Find a job"
      searchText={(row) => [row.position, row.company, row.tag, row.date, ...row.skill].join(" ")}
      deleteMessage="This removes the job from the live site right away. It cannot be undone."
      renderFields={(row, field) => (
        <>
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <TextInput id={field.id("position")} label="Position" required value={row.position} onChange={(position) => field.update({ position })} error={field.error("position")} />
            <TextInput id={field.id("company")} label="Company" required value={row.company} onChange={(company) => field.update({ company })} error={field.error("company")} />
            <TextInput id={field.id("date")} label="Dates" info="Shown exactly as written, for example April 2026 - Present." value={row.date} onChange={(date) => field.update({ date })} />
            <TextInput id={field.id("tag")} label="Tag" required info="Short unique name the site uses to switch between jobs, for example viro." value={row.tag} onChange={(tag) => field.update({ tag })} error={field.error("tag")} />
          </div>
          <TextInput id={field.id("link")} type="url" label="Company logo link" required info="Full image link. Visitors click the logo on the site to open this job." value={row.link} onChange={(link) => field.update({ link })} error={field.error("link")} />
          <TextAreaInput
            id={field.id("desc")}
            label="Responsibilities"
            info="Each line becomes one bullet point on the site. Empty lines are ignored."
            value={row.desc.join("\n")}
            onChange={(value) => field.update({ desc: value.split("\n") })}
          />
          <ChipInput id={field.id("skills")} label="Skills used" values={row.skill} onChange={(skill) => field.update({ skill })} />
        </>
      )}
    />
  )
}
