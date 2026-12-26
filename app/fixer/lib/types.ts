/**
 * Every editor tells the dashboard whether it has unsaved edits, so switching
 * sections or logging out can ask before discarding them.
 */
export type EditorProps = {
  onDirtyChange?: (dirty: boolean) => void
}

export type SaveStatus = "idle" | "saving" | "success" | "error"

/** Field id -> message. The first key is focused when a save is blocked. */
export type FieldErrors = Record<string, string>
