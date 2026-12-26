'use client'
import { useCallback, useEffect, useRef, useState } from "react"
import type { ListResource } from "@/lib/api/admin"
import { describeApiError, isNotFound } from "@/lib/api/errors"
import { useSaveStatus } from "./editorHooks"

/** A row being edited: saved rows have an id, drafts only a local key. */
export type ListRow<T> = Omit<T, "id"> & { id?: number; _key: string }

type ListEditorOptions<T> = {
  resource: ListResource<T>
  /** Plural noun used in messages, e.g. "projects". */
  noun: string
  toPayload: (row: ListRow<T>, index: number) => object
}

let draftCounter = 0
const nextDraftKey = () => `draft-${Date.now()}-${++draftCounter}`

/**
 * Shared state for the list sections (experience, skills, projects,
 * certifications, recommendations).
 * - New entries are local drafts until Save, so nothing half-filled goes live.
 * - Save PUTs existing rows and POSTs drafts. Each created id is written back
 *   to its row immediately, so a partly failed save never creates duplicates
 *   when the owner retries.
 * - Edits typed while a save is in flight stay marked unsaved.
 */
export function useListEditor<T extends { id?: number }>({ resource, noun, toPayload }: ListEditorOptions<T>) {
  const [rows, setRows] = useState<ListRow<T>[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [loadError, setLoadError] = useState<string>("")
  const [isDirty, setIsDirty] = useState<boolean>(false)
  const status = useSaveStatus()
  const savingRef = useRef<boolean>(false)
  const editVersionRef = useRef<number>(0)

  // State is only set when the request settles (never synchronously in the effect).
  const fetchRows = useCallback(
    () =>
      resource.list().then(
        (data) => {
          setRows(data.map((row) => ({ ...row, _key: `id-${row.id}` })))
          setIsDirty(false)
          setLoading(false)
        },
        (error: unknown) => {
          setLoadError(describeApiError(error, `Could not load ${noun}.`))
          setLoading(false)
        },
      ),
    [resource, noun],
  )

  // First load: the initial state is already "loading".
  useEffect(() => {
    void fetchRows()
  }, [fetchRows])

  const reload = useCallback(() => {
    setLoading(true)
    setLoadError("")
    void fetchRows()
  }, [fetchRows])

  const markEdited = () => {
    editVersionRef.current += 1
    setIsDirty(true)
  }

  const update = (key: string, patch: Partial<T>) => {
    setRows((prev) => prev.map((row) => (row._key === key ? { ...row, ...patch } : row)))
    markEdited()
  }

  const move = (index: number, direction: "up" | "down") => {
    const target = direction === "up" ? index - 1 : index + 1
    setRows((prev) => {
      if (target < 0 || target >= prev.length) return prev
      const next = [...prev]
      ;[next[index], next[target]] = [next[target], next[index]]
      return next
    })
    markEdited()
  }

  const addDraft = (draft: Omit<T, "id">): string => {
    const key = nextDraftKey()
    setRows((prev) => [...prev, { ...draft, id: undefined, _key: key }])
    markEdited()
    return key
  }

  /** Saved rows are deleted on the server right away; drafts are only local. */
  const remove = async (key: string): Promise<boolean> => {
    const target = rows.find((row) => row._key === key)
    if (!target) return true
    if (target.id) {
      try {
        await resource.remove(target.id)
      } catch (error) {
        // 404 means it is already gone; anything else is a real failure.
        if (!isNotFound(error)) {
          status.fail(describeApiError(error, "Could not delete. Please try again."))
          return false
        }
      }
    }
    setRows((prev) => prev.filter((row) => row._key !== key))
    return true
  }

  const save = async (): Promise<boolean> => {
    if (savingRef.current) return false
    savingRef.current = true
    status.saving()
    const snapshot = rows
    const versionAtStart = editVersionRef.current
    try {
      const results = await Promise.allSettled(
        snapshot.map((row, index) =>
          row.id ? resource.update(row.id, toPayload(row, index)) : resource.create(toPayload(row, index)),
        ),
      )

      const createdIds = new Map<string, number>()
      results.forEach((result, index) => {
        const row = snapshot[index]
        if (result.status === "fulfilled" && !row.id && typeof result.value.id === "number") {
          createdIds.set(row._key, result.value.id)
        }
      })
      if (createdIds.size > 0) {
        setRows((prev) => prev.map((row) => (createdIds.has(row._key) ? { ...row, id: createdIds.get(row._key) } : row)))
      }

      const failures = results.flatMap((result, index) =>
        result.status === "rejected" ? [{ index, reason: result.reason as unknown }] : [],
      )
      if (failures.length > 0) {
        const reason = describeApiError(failures[0].reason, `Error saving ${noun}. Please try again.`)
        status.fail(
          failures.length === results.length
            ? reason
            : `${failures.length} of ${results.length} ${noun} not saved (#${failures[0].index + 1}): ${reason}`,
        )
        return false
      }

      if (editVersionRef.current === versionAtStart) setIsDirty(false)
      status.succeed()
      return true
    } finally {
      savingRef.current = false
    }
  }

  return {
    rows,
    loading,
    loadError,
    reload,
    isDirty,
    update,
    move,
    addDraft,
    remove,
    save,
    ...status,
  }
}

export type ListEditorState<T extends { id?: number }> = ReturnType<typeof useListEditor<T>>
