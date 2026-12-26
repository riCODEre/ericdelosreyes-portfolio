'use client'
import { skillsApi } from "@/lib/api/admin"
import type { Skill } from "@/lib/types/content"
import type { EditorProps, FieldErrors } from "../../lib/types"
import type { ListRow } from "../../lib/useListEditor"
import { ChipInput, TextInput } from "../Fields"
import ListEditor from "../ListEditor"

function validate(rows: ListRow<Skill>[], fieldId: (field: string, key: string) => string): FieldErrors {
  const errors: FieldErrors = {}
  rows.forEach((row) => {
    if (!row.title.trim()) errors[fieldId("title", row._key)] = "Enter a group name."
  })
  return errors
}

export default function SkillsEditor({ onDirtyChange }: EditorProps) {
  return (
    <ListEditor<Skill>
      onDirtyChange={onDirtyChange}
      title="Skills"
      noun={{ one: "skill group", many: "skill groups" }}
      resource={skillsApi}
      toPayload={(row, index) => ({ title: row.title.trim(), skillSet: row.skillSet, sortOrder: index })}
      idPrefix="skills"
      newRow={() => ({ title: "", skillSet: [] })}
      firstField="title"
      validate={validate}
      rowTitle={(row) => row.title}
      searchLabel="Find a skill"
      searchText={(row) => [row.title, ...row.skillSet].join(" ")}
      deleteMessage="This removes the group and all its skills from the live site right away. It cannot be undone."
      twoColumns
      renderFields={(row, field) => (
        <>
          <TextInput id={field.id("title")} label="Group name" required info="Heading for this group on the site, for example Frontend." value={row.title} onChange={(title) => field.update({ title })} error={field.error("title")} />
          <ChipInput id={field.id("items")} label="Skills" values={row.skillSet} onChange={(skillSet) => field.update({ skillSet })} />
        </>
      )}
    />
  )
}
