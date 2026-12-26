'use client'
import { useState, type ReactNode } from "react"
import type { ListResource } from "@/lib/api/admin"
import { focusFirstError, useFocusWhenRendered, useUnsavedChanges } from "../lib/editorHooks"
import type { EditorProps, FieldErrors } from "../lib/types"
import { useListEditor, type ListRow } from "../lib/useListEditor"
import { useUrlParam } from "../lib/useUrlParam"
import { MESSAGES } from "../lib/validation"
import ConfirmDialog from "./ConfirmDialog"
import { SearchInput, SelectFilter } from "./Fields"
import SaveBar from "./SaveBar"
import { AddButton, EDITOR_BODY, EmptyState, ItemCard, LoadErrorState, LoadingState } from "./ui"

/** Query params for the list toolbar; AdminShell clears them when the section changes. */
export const SEARCH_PARAM = "q"
export const FILTER_PARAM = "filter"

const REORDER_BLOCKED = "Clear the search and filter to reorder."

/** What a row's fields need: their DOM ids, their errors, and how to change the row. */
export type RowFields<T> = {
  id: (field: string) => string
  error: (field: string) => string | undefined
  update: (patch: Partial<T>) => void
}

type ListEditorProps<T extends { id?: number }> = EditorProps & {
  /** Section title, e.g. "Projects". */
  title: string
  /** Singular and plural nouns, e.g. { one: "project", many: "projects" }. */
  noun: { one: string; many: string }
  resource: ListResource<T>
  toPayload: (row: ListRow<T>, index: number) => object
  /** Prefix for field ids, e.g. "proj" gives "proj-title-<key>". */
  idPrefix: string
  newRow: () => Omit<T, "id">
  /** Field focused when an entry is added. */
  firstField: string
  validate: (rows: ListRow<T>[], fieldId: (field: string, key: string) => string) => FieldErrors
  rowTitle: (row: ListRow<T>) => string
  /** Search box label, e.g. "Find a project". */
  searchLabel: string
  /** Text the search box matches against. */
  searchText: (row: ListRow<T>) => string
  /** Optional dropdown filter over one text field (e.g. project type). */
  filter?: { label: string; valueOf: (row: ListRow<T>) => string }
  /** What deleting a saved entry does, shown in the confirm modal. */
  deleteMessage: string
  /** Cards in two columns on desktop (short cards). */
  twoColumns?: boolean
  renderFields: (row: ListRow<T>, fields: RowFields<T>) => ReactNode
  /** Rendered once above the cards with all rows, e.g. a shared <datalist>. */
  extra?: (rows: ListRow<T>[]) => ReactNode
}

/**
 * One page for every list section: save bar, search and filter, entry cards
 * with reorder and delete, add, and the delete confirmation modal.
 * Search and filter only hide cards; Save always sends every entry.
 */
export default function ListEditor<T extends { id?: number }>({
  onDirtyChange,
  title,
  noun,
  resource,
  toPayload,
  idPrefix,
  newRow,
  firstField,
  validate,
  rowTitle,
  searchLabel,
  searchText,
  filter,
  deleteMessage,
  twoColumns = false,
  renderFields,
  extra,
}: ListEditorProps<T>) {
  const editor = useListEditor<T>({ resource, noun: noun.many, toPayload })
  const [showErrors, setShowErrors] = useState<boolean>(false)
  const [pendingDelete, setPendingDelete] = useState<ListRow<T> | null>(null)
  const [query, setQuery] = useUrlParam(SEARCH_PARAM)
  const [filterValue, setFilterValue] = useUrlParam(FILTER_PARAM)
  const focusWhenRendered = useFocusWhenRendered()
  useUnsavedChanges(editor.isDirty, onDirtyChange)

  const fieldId = (field: string, key: string) => `${idPrefix}-${field}-${key}`
  const errors = showErrors ? validate(editor.rows, fieldId) : {}

  const needle = query.trim().toLowerCase()
  const matches = (row: ListRow<T>) =>
    (!needle || searchText(row).toLowerCase().includes(needle)) && (!filter || !filterValue || filter.valueOf(row) === filterValue)
  const filtering = Boolean(needle || (filter && filterValue))
  const visibleRows = editor.rows.filter(matches)
  const filterOptions = filter
    ? Array.from(new Set(editor.rows.map((row) => filter.valueOf(row).trim()).filter(Boolean))).sort()
    : []

  const clearFilters = () => {
    setQuery("")
    setFilterValue("")
  }

  const handleSave = async () => {
    const validationErrors = validate(editor.rows, fieldId)
    const firstError = Object.keys(validationErrors)[0]
    if (firstError) {
      setShowErrors(true)
      editor.fail(MESSAGES.fixFields)
      // A hidden card can hold the error: show everything, then focus it.
      if (filtering) {
        clearFilters()
        focusWhenRendered(firstError)
      } else {
        focusFirstError(validationErrors)
      }
      return
    }
    if (await editor.save()) setShowErrors(false)
  }

  const handleAdd = () => {
    clearFilters()
    const key = editor.addDraft(newRow())
    focusWhenRendered(fieldId(firstField, key))
  }

  const confirmDelete = () => {
    const key = pendingDelete?._key
    setPendingDelete(null)
    if (key) void editor.remove(key)
  }

  return (
    <div>
      <SaveBar
        title={title}
        onSave={handleSave}
        saveStatus={editor.saveStatus}
        errorMessage={editor.errorMessage}
        isDirty={editor.isDirty}
        canSave={!editor.loading && !editor.loadError}
      />
      <main className={EDITOR_BODY}>
        {editor.loading ? (
          <LoadingState text={`Loading ${noun.many}…`} />
        ) : editor.loadError ? (
          <LoadErrorState message={editor.loadError} onRetry={editor.reload} />
        ) : (
          <>
            <div className="flex flex-col gap-4 lg:flex-row lg:items-end">
              <div className={`grid flex-1 grid-cols-1 gap-4 ${filter ? "lg:grid-cols-[minmax(0,24rem)_minmax(0,14rem)]" : "lg:grid-cols-[minmax(0,24rem)]"}`}>
                <SearchInput label={searchLabel} value={query} onChange={setQuery} />
                {filter && (
                  <SelectFilter label={filter.label} value={filterValue} options={filterOptions} onChange={setFilterValue} />
                )}
              </div>
              <p role="status" aria-live="polite" className="text-sm text-muted empty:hidden lg:pb-2">
                {filtering ? `Showing ${visibleRows.length} of ${editor.rows.length} ${noun.many}` : ""}
              </p>
            </div>

            {extra?.(editor.rows)}
            {editor.rows.length === 0 && <EmptyState text={`No ${noun.many} yet.`} />}
            {editor.rows.length > 0 && visibleRows.length === 0 && (
              <EmptyState text={`No ${noun.many} match the search.`} />
            )}
            <div className={twoColumns ? "grid grid-cols-1 gap-5 lg:grid-cols-2" : "space-y-5"}>
              {visibleRows.map((row) => {
                const index = editor.rows.indexOf(row)
                return (
                  <ItemCard
                    key={row._key}
                    index={index}
                    total={editor.rows.length}
                    title={rowTitle(row)}
                    noun={noun.one}
                    isDraft={!row.id}
                    onMove={(direction) => editor.move(index, direction)}
                    moveBlockedReason={filtering ? REORDER_BLOCKED : undefined}
                    onDelete={() => setPendingDelete(row)}
                  >
                    {renderFields(row, {
                      id: (field) => fieldId(field, row._key),
                      error: (field) => errors[fieldId(field, row._key)],
                      update: (patch) => editor.update(row._key, patch),
                    })}
                  </ItemCard>
                )
              })}
            </div>
            <AddButton label={`Add ${noun.one}`} onClick={handleAdd} />
          </>
        )}
      </main>
      <ConfirmDialog
        open={pendingDelete !== null}
        title={pendingDelete?.id ? `Delete ${noun.one}` : `Discard new ${noun.one}`}
        message={pendingDelete?.id ? deleteMessage : `This ${noun.one} was never saved. It will be discarded.`}
        confirmLabel={pendingDelete?.id ? "Delete" : "Discard"}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  )
}
