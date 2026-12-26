// The editor hooks moved to app/fixer/lib/. This re-export keeps existing imports (tests) working.
export { focusFirstError, useFocusWhenRendered, useSaveStatus, useUnsavedChanges } from "../lib/editorHooks"
export { useListEditor, type ListRow } from "../lib/useListEditor"
