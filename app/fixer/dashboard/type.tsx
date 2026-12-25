
// Every editor tells the dashboard whether it has unsaved edits, so switching
// sections or logging out can ask before discarding them.
export type EditorProps = {
    onDirtyChange?: (dirty: boolean) => void
}

export type Menu = {
    name: string
    Icon: React.ElementType
    Comp: React.ComponentType<EditorProps>
}

export type SaveStatus = "idle" | "saving" | "success" | "error";

export type NavProps = {
    title: string
    onClickSave: () => void
    saveStatus: SaveStatus
    errorMessage?: string
    isDirty: boolean
    // False when the section failed to load: saving would act on missing data.
    canSave?: boolean
};
