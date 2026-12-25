"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { apiClient } from "@/app/services"
import { describeApiError, isNotFound } from "../services"
import type { SaveStatus } from "./type"

const SUCCESS_VISIBLE_MS = 2500

// One save-status state machine for every editor: Saving… / Saved / Failed with reason.
export function useSaveStatus() {
    const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle")
    const [errorMessage, setErrorMessage] = useState<string>("")
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

    const clearTimer = useCallback(() => {
        if (timerRef.current) {
            clearTimeout(timerRef.current)
            timerRef.current = null
        }
    }, [])

    useEffect(() => clearTimer, [clearTimer])

    const saving = useCallback(() => {
        clearTimer()
        setErrorMessage("")
        setSaveStatus("saving")
    }, [clearTimer])

    const succeed = useCallback(() => {
        clearTimer()
        setSaveStatus("success")
        timerRef.current = setTimeout(() => setSaveStatus("idle"), SUCCESS_VISIBLE_MS)
    }, [clearTimer])

    const fail = useCallback((message: string) => {
        clearTimer()
        setErrorMessage(message)
        setSaveStatus("error")
    }, [clearTimer])

    return { saveStatus, errorMessage, saving, succeed, fail }
}

// Warns before closing the tab with unsaved edits and reports dirtiness to the dashboard.
export function useUnsavedChanges(isDirty: boolean, onDirtyChange?: (dirty: boolean) => void) {
    useEffect(() => {
        if (!isDirty) return
        function handleBeforeUnload(e: BeforeUnloadEvent) {
            e.preventDefault()
            e.returnValue = ""
        }
        window.addEventListener("beforeunload", handleBeforeUnload)
        return () => window.removeEventListener("beforeunload", handleBeforeUnload)
    }, [isDirty])

    useEffect(() => {
        onDirtyChange?.(isDirty)
    }, [isDirty, onDirtyChange])

    useEffect(() => () => onDirtyChange?.(false), [onDirtyChange])
}

// Moves keyboard focus to the first field that failed validation.
export function focusFirstError(errors: Record<string, string>) {
    const firstId = Object.keys(errors)[0]
    if (!firstId) return
    const element = document.getElementById(firstId)
    element?.focus()
    element?.scrollIntoView({ block: "center", behavior: "smooth" })
}

// Focuses an element once it has rendered (e.g. the first field of a newly added entry).
export function useFocusWhenRendered() {
    const targetRef = useRef<string | null>(null)
    useEffect(() => {
        const targetId = targetRef.current
        if (!targetId) return
        const element = document.getElementById(targetId)
        if (!element) return
        targetRef.current = null
        element.focus()
        element.scrollIntoView({ block: "center", behavior: "smooth" })
    })
    return useCallback((id: string) => {
        targetRef.current = id
    }, [])
}

export type ListRow<T> = Omit<T, "id"> & { id?: number; _key: string }

type ListEditorOptions<T> = {
    // Collection path with trailing slash, e.g. "/projects/".
    path: string
    // Plural noun used in messages, e.g. "projects".
    noun: string
    toPayload: (row: ListRow<T>, index: number) => object
}

let draftCounter = 0
const nextDraftKey = () => `draft-${Date.now()}-${++draftCounter}`

/*
 * Shared state for the list sections (experience, skills, projects,
 * certifications, recommendations).
 * - New entries are local drafts until Save, so nothing half-filled goes live.
 * - Save PUTs existing rows and POSTs drafts. Each created id is written back
 *   to its row immediately, so a partly failed save never creates duplicates
 *   when the owner retries.
 * - Edits typed while a save is in flight stay marked unsaved.
 */
export function useListEditor<T extends { id?: number }>({ path, noun, toPayload }: ListEditorOptions<T>) {
    const [rows, setRows] = useState<ListRow<T>[]>([])
    const [loading, setLoading] = useState<boolean>(true)
    const [loadError, setLoadError] = useState<string>("")
    const [isDirty, setIsDirty] = useState<boolean>(false)
    const status = useSaveStatus()
    const savingRef = useRef<boolean>(false)
    const editVersionRef = useRef<number>(0)

    const load = useCallback(async () => {
        setLoading(true)
        setLoadError("")
        try {
            const response = await apiClient.get<T[]>(path)
            setRows(response.data.map((row) => ({ ...row, _key: `id-${row.id}` })))
            setIsDirty(false)
        } catch (error) {
            console.error(`Error fetching ${noun}:`, error)
            setLoadError(describeApiError(error, `Could not load ${noun}.`))
        } finally {
            setLoading(false)
        }
    }, [path, noun])

    useEffect(() => {
        void load()
    }, [load])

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

    const addDraft = (draft: T): string => {
        const key = nextDraftKey()
        setRows((prev) => [...prev, { ...draft, id: undefined, _key: key }])
        markEdited()
        return key
    }

    // Saved rows are deleted on the server right away; drafts are only local.
    const remove = async (key: string): Promise<boolean> => {
        const target = rows.find((row) => row._key === key)
        if (!target) return true
        if (target.id) {
            try {
                await apiClient.delete(`${path}${target.id}`)
            } catch (error) {
                // 404 means it is already gone; anything else is a real failure.
                if (!isNotFound(error)) {
                    console.error(`Error deleting from ${noun}:`, error)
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
                    row.id
                        ? apiClient.put<T>(`${path}${row.id}`, toPayload(row, index))
                        : apiClient.post<T>(path, toPayload(row, index))
                )
            )

            const createdIds = new Map<string, number>()
            results.forEach((result, index) => {
                const row = snapshot[index]
                if (result.status === "fulfilled" && !row.id && typeof result.value.data.id === "number") {
                    createdIds.set(row._key, result.value.data.id)
                }
            })
            if (createdIds.size > 0) {
                setRows((prev) => prev.map((row) => (createdIds.has(row._key) ? { ...row, id: createdIds.get(row._key) } : row)))
            }

            const failures = results.flatMap((result, index) => (result.status === "rejected" ? [{ index, reason: result.reason }] : []))
            if (failures.length > 0) {
                console.error(`Error saving ${noun}:`, failures)
                const reason = describeApiError(failures[0].reason, `Error saving ${noun}. Please try again.`)
                status.fail(failures.length === results.length
                    ? reason
                    : `${failures.length} of ${results.length} ${noun} not saved (#${failures[0].index + 1}): ${reason}`)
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
        reload: load,
        isDirty,
        update,
        move,
        addDraft,
        remove,
        save,
        ...status,
    }
}
