'use client'
import { certificationsApi } from "@/lib/api/admin"
import type { Cert } from "@/lib/types/content"
import type { EditorProps, FieldErrors } from "../../lib/types"
import type { ListRow } from "../../lib/useListEditor"
import { MESSAGES, isValidUrl } from "../../lib/validation"
import { TextInput } from "../Fields"
import ListEditor from "../ListEditor"

const MIN_CERT_YEAR = 1950
const maxCertYear = () => new Date().getFullYear() + 1

function validate(rows: ListRow<Cert>[], fieldId: (field: string, key: string) => string): FieldErrors {
  const errors: FieldErrors = {}
  const maxYear = maxCertYear()
  rows.forEach((row) => {
    if (!row.title.trim()) errors[fieldId("title", row._key)] = "Enter the certification name."
    if (!row.issuer.trim()) errors[fieldId("issuer", row._key)] = "Enter who issued it."
    const year = Number(row.year)
    if (!Number.isInteger(year) || year < MIN_CERT_YEAR || year > maxYear) {
      errors[fieldId("year", row._key)] = `Enter a year between ${MIN_CERT_YEAR} and ${maxYear}.`
    }
    if (!isValidUrl(row.link)) errors[fieldId("link", row._key)] = MESSAGES.fullLink
  })
  return errors
}

export default function CertificationsEditor({ onDirtyChange }: EditorProps) {
  return (
    <ListEditor<Cert>
      onDirtyChange={onDirtyChange}
      title="Certifications"
      noun={{ one: "certification", many: "certifications" }}
      resource={certificationsApi}
      toPayload={(row, index) => ({
        title: row.title.trim(),
        issuer: row.issuer.trim(),
        year: Number(row.year),
        link: row.link.trim(),
        sortOrder: index,
      })}
      idPrefix="cert"
      newRow={() => ({ title: "", issuer: "", year: new Date().getFullYear(), link: "" })}
      firstField="title"
      validate={validate}
      rowTitle={(row) => row.title}
      searchLabel="Find a certification"
      searchText={(row) => [row.title, row.issuer, String(row.year || "")].join(" ")}
      deleteMessage="This removes the certification from the live site right away. It cannot be undone."
      renderFields={(row, field) => (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <TextInput id={field.id("title")} label="Certification" required value={row.title} onChange={(title) => field.update({ title })} error={field.error("title")} />
          <TextInput id={field.id("issuer")} label="Issued by" required value={row.issuer} onChange={(issuer) => field.update({ issuer })} error={field.error("issuer")} />
          <TextInput
            id={field.id("year")}
            type="number"
            label="Year"
            required
            min={MIN_CERT_YEAR}
            max={maxCertYear()}
            value={row.year || ""}
            onChange={(value) => field.update({ year: value === "" ? 0 : Number(value) })}
            error={field.error("year")}
          />
          <TextInput id={field.id("link")} type="url" label="Certificate link" info="Opens when a visitor clicks the certification." value={row.link} onChange={(link) => field.update({ link })} error={field.error("link")} />
        </div>
      )}
    />
  )
}
