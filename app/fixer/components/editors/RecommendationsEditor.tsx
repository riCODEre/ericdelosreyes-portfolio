'use client'
import { recommendationsApi } from "@/lib/api/admin"
import type { Recommendation } from "@/lib/types/content"
import type { EditorProps, FieldErrors } from "../../lib/types"
import type { ListRow } from "../../lib/useListEditor"
import { TextAreaInput, TextInput } from "../Fields"
import ListEditor from "../ListEditor"

function validate(rows: ListRow<Recommendation>[], fieldId: (field: string, key: string) => string): FieldErrors {
  const errors: FieldErrors = {}
  rows.forEach((row) => {
    if (!row.name.trim()) errors[fieldId("name", row._key)] = "Enter the person's name."
    if (!row.remark.trim()) errors[fieldId("remark", row._key)] = "Enter the recommendation text."
  })
  return errors
}

export default function RecommendationsEditor({ onDirtyChange }: EditorProps) {
  return (
    <ListEditor<Recommendation>
      onDirtyChange={onDirtyChange}
      title="Recommendations"
      noun={{ one: "recommendation", many: "recommendations" }}
      resource={recommendationsApi}
      toPayload={(row, index) => ({
        name: row.name.trim(),
        positionCompany: row.positionCompany.trim(),
        remark: row.remark,
        sortOrder: index,
      })}
      idPrefix="recs"
      newRow={() => ({ name: "", positionCompany: "", remark: "" })}
      firstField="name"
      validate={validate}
      rowTitle={(row) => row.name}
      searchLabel="Find a recommendation"
      searchText={(row) => [row.name, row.positionCompany, row.remark].join(" ")}
      deleteMessage="This removes the recommendation from the live site right away. It cannot be undone."
      renderFields={(row, field) => (
        <>
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <TextInput id={field.id("name")} label="Name" required value={row.name} onChange={(name) => field.update({ name })} error={field.error("name")} />
            <TextInput id={field.id("role")} label="Role and company" info="Shown under the name, for example IT Solutions Manager @ Aboitiz Foods." value={row.positionCompany} onChange={(positionCompany) => field.update({ positionCompany })} />
          </div>
          <TextAreaInput id={field.id("remark")} label="Recommendation" required value={row.remark} onChange={(remark) => field.update({ remark })} error={field.error("remark")} />
        </>
      )}
    />
  )
}
