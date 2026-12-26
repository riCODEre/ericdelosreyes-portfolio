'use client'
import { useCallback, useEffect, useRef, useState } from "react"
import type { FieldErrors, SaveStatus } from "./types"

const SUCCESS_VISIBLE_MS = 2500

/** One save-status state machine for every editor: Saving… / Saved / Failed with a reason. */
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

/** Warns before closing the tab with unsaved edits and reports dirtiness to the dashboard. */
export function useUnsavedChanges(isDirty: boolean, onDirtyChange?: (dirty: boolean) => void) {
  useEffect(() => {
    if (!isDirty) return
    function handleBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault()
      event.returnValue = ""
    }
    window.addEventListener("beforeunload", handleBeforeUnload)
    return () => window.removeEventListener("beforeunload", handleBeforeUnload)
  }, [isDirty])

  useEffect(() => {
    onDirtyChange?.(isDirty)
  }, [isDirty, onDirtyChange])

  useEffect(() => () => onDirtyChange?.(false), [onDirtyChange])
}

function focusAndReveal(element: HTMLElement) {
  element.focus()
  element.scrollIntoView({ block: "center", behavior: "smooth" })
}

/** Moves keyboard focus to the first field that failed validation. */
export function focusFirstError(errors: FieldErrors) {
  const firstId = Object.keys(errors)[0]
  if (!firstId) return
  const element = document.getElementById(firstId)
  if (element) focusAndReveal(element)
}

/**
 * Focuses an element once it has rendered (the first field of a new entry, or
 * a field hidden by a search that is being cleared).
 */
export function useFocusWhenRendered() {
  const targetRef = useRef<string | null>(null)
  useEffect(() => {
    const targetId = targetRef.current
    if (!targetId) return
    const element = document.getElementById(targetId)
    if (!element) return
    targetRef.current = null
    focusAndReveal(element)
  })
  return useCallback((id: string) => {
    targetRef.current = id
  }, [])
}
