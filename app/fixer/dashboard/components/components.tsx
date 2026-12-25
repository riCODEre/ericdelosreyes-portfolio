"use client"

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react"
import { ArrowDown, ArrowUp, Info, Loader2, Plus, RotateCw, Trash, X } from "lucide-react"
import { useTheme } from "@/app/context"

// ---------- Theme ----------

export function useAdminTheme() {
    const { themeMode } = useTheme()
    const light = themeMode === "light"
    return {
        light,
        page: light ? "bg-white text-black" : "bg-[#080A0C] text-white",
        heading: light ? "text-black" : "text-white",
        muted: light ? "text-gray-600" : "text-gray-400",
        input: light
            ? "bg-white text-black border-gray-300"
            : "bg-black/40 text-white/90 border-gray-600",
        surface: light ? "bg-white" : "bg-[#080A0C]",
        hover: light ? "hover:bg-black/5" : "hover:bg-white/10",
    }
}

// One focus ring for every control.
export const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-500"

// One primary, one secondary, one destructive button style.
export const primaryButton = `btn-primary inline-flex items-center justify-center gap-2 rounded-lg px-5 py-2 text-sm font-medium text-black disabled:opacity-60 ${focusRing}`
export const secondaryButton = `inline-flex items-center justify-center gap-2 rounded-lg border border-cyan-500/40 px-4 py-2 text-sm text-cyan-500 hover:bg-cyan-500/10 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${focusRing}`
export const destructiveButton = `inline-flex items-center justify-center gap-2 rounded-lg bg-red-500 px-4 py-2 text-sm text-white hover:bg-red-600 cursor-pointer ${focusRing}`
const iconButton = `inline-flex h-8 w-8 items-center justify-center rounded-md cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 ${focusRing}`

// ---------- Labels, notes, errors ----------

// Field notes live behind a small "i" button beside the label, never under the input.
export function InfoButton({ label, text }: { label: string; text: string }){
    const [open, setOpen] = useState(false)
    const noteId = useId()
    const wrapperRef = useRef<HTMLSpanElement>(null)
    const t = useAdminTheme()

    useEffect(() => {
        if (!open) return
        function handlePointer(e: PointerEvent){
            if (!wrapperRef.current?.contains(e.target as Node)) setOpen(false)
        }
        function handleKey(e: KeyboardEvent){
            if (e.key === "Escape") setOpen(false)
        }
        document.addEventListener("pointerdown", handlePointer)
        document.addEventListener("keydown", handleKey)
        return () => {
            document.removeEventListener("pointerdown", handlePointer)
            document.removeEventListener("keydown", handleKey)
        }
    }, [open])

    return (
        <span ref={wrapperRef} className="relative inline-flex">
            <button
                type="button"
                aria-label={`About ${label}`}
                aria-expanded={open}
                aria-controls={noteId}
                onClick={() => setOpen((v) => !v)}
                className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-gray-500 hover:text-cyan-500 cursor-pointer ${focusRing}`}
            >
                <Info size={14} />
            </button>
            {open && (
                <span
                    id={noteId}
                    role="note"
                    className={`absolute left-0 top-6 z-20 w-64 rounded-lg border border-cyan-500/30 p-3 text-xs font-normal normal-case shadow-lg ${t.surface} ${t.muted}`}
                >
                    {text}
                </span>
            )}
        </span>
    )
}

type FieldLabelProps = {
    htmlFor: string
    text: string
    required?: boolean
    info?: string
}

export function FieldLabel({ htmlFor, text, required, info }: FieldLabelProps){
    const t = useAdminTheme()
    return (
        <span className="flex items-center gap-1.5">
            <label htmlFor={htmlFor} className={`text-sm font-medium ${t.heading}`}>
                {text}
                {required && <span className="text-red-500" aria-hidden="true"> *</span>}
            </label>
            {info && <InfoButton label={text} text={info} />}
        </span>
    )
}

function FieldError({ id, message }: { id: string; message?: string }){
    if (!message) return null
    return <p id={id} className="text-xs text-red-500">{message}</p>
}

const inputBase = "w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:border-cyan-500 focus-visible:ring-2 focus-visible:ring-cyan-500/40 disabled:opacity-60"

// ---------- Inputs ----------

type TextInputProps = {
    id: string
    label: string
    value: string | number
    onChange: (value: string) => void
    type?: "text" | "email" | "url" | "number" | "date" | "password"
    required?: boolean
    info?: string
    error?: string
    min?: number
    max?: number
    list?: string
    autoComplete?: string
    className?: string
}

export function TextInput({ id, label, value, onChange, type = "text", required, info, error, min, max, list, autoComplete, className = "" }: TextInputProps){
    const t = useAdminTheme()
    const errorId = `${id}-error`
    return (
        <div className={`flex flex-col gap-1 ${className}`}>
            <FieldLabel htmlFor={id} text={label} required={required} info={info} />
            <input
                id={id}
                type={type}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                required={required}
                aria-required={required}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? errorId : undefined}
                min={min}
                max={max}
                list={list}
                autoComplete={autoComplete}
                inputMode={type === "number" ? "numeric" : undefined}
                className={`${inputBase} ${t.input} ${error ? "border-red-500" : ""}`}
            />
            <FieldError id={errorId} message={error} />
        </div>
    )
}

type TextAreaInputProps = {
    id: string
    label: string
    value: string
    onChange: (value: string) => void
    required?: boolean
    info?: string
    error?: string
    minRows?: number
    className?: string
}

// Grows with its content instead of scrolling inside the page.
export function TextAreaInput({ id, label, value, onChange, required, info, error, minRows = 3, className = "" }: TextAreaInputProps){
    const t = useAdminTheme()
    const ref = useRef<HTMLTextAreaElement>(null)
    const errorId = `${id}-error`

    useLayoutEffect(() => {
        const el = ref.current
        if (!el) return
        el.style.height = "auto"
        el.style.height = `${el.scrollHeight + 2}px`
    }, [value])

    return (
        <div className={`flex flex-col gap-1 ${className}`}>
            <FieldLabel htmlFor={id} text={label} required={required} info={info} />
            <textarea
                ref={ref}
                id={id}
                rows={minRows}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                required={required}
                aria-required={required}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? errorId : undefined}
                className={`${inputBase} ${t.input} resize-none overflow-hidden leading-relaxed ${error ? "border-red-500" : ""}`}
            />
            <FieldError id={errorId} message={error} />
        </div>
    )
}

type ChipInputProps = {
    id: string
    label: string
    values: string[]
    onChange: (values: string[]) => void
    info?: string
    error?: string
    required?: boolean
}

// Tag list: type and press Enter (or comma) to add; each chip has its own remove button.
export function ChipInput({ id, label, values, onChange, info = "Type a skill and press Enter or comma to add it.", error, required }: ChipInputProps){
    const t = useAdminTheme()
    const [draft, setDraft] = useState("")
    const errorId = `${id}-error`

    // Adds one or more typed values, skipping blanks and case-insensitive duplicates.
    const addValues = (incoming: string[]) => {
        const next = [...values]
        for (const raw of incoming) {
            const value = raw.trim()
            if (value && !next.some((v) => v.toLowerCase() === value.toLowerCase())) next.push(value)
        }
        if (next.length !== values.length) onChange(next)
    }

    const commit = () => {
        addValues([draft])
        setDraft("")
    }

    return (
        <div className="flex flex-col gap-1">
            <FieldLabel htmlFor={id} text={label} required={required} info={info} />
            <div className={`flex flex-wrap items-center gap-2 rounded-lg border px-2 py-2 focus-within:border-cyan-500 ${t.input} ${error ? "border-red-500" : ""}`}>
                {values.map((value, index) => (
                    <span key={`${value}-${index}`} className="inline-flex items-center gap-1 rounded-md border border-cyan-500/30 bg-cyan-500/10 py-0.5 pl-2 pr-1 text-sm">
                        {value}
                        <button
                            type="button"
                            aria-label={`Remove ${value}`}
                            onClick={() => onChange(values.filter((_, i) => i !== index))}
                            className={`inline-flex h-5 w-5 items-center justify-center rounded text-gray-500 hover:text-red-500 cursor-pointer ${focusRing}`}
                        >
                            <X size={12} />
                        </button>
                    </span>
                ))}
                <input
                    id={id}
                    value={draft}
                    onChange={(e) => {
                        const next = e.target.value
                        if (!next.includes(",")) {
                            setDraft(next)
                            return
                        }
                        // A comma (typed or pasted "A, B, C") commits everything before it.
                        const parts = next.split(",")
                        const rest = parts.pop() ?? ""
                        addValues(parts)
                        setDraft(rest)
                    }}
                    onKeyDown={(e) => {
                        if (e.key === "Enter") {
                            e.preventDefault()
                            commit()
                        }
                    }}
                    onBlur={commit}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={error ? errorId : undefined}
                    className="min-w-32 flex-1 border-0 bg-transparent px-1 py-0.5 text-sm shadow-none outline-none ring-0 focus:outline-none focus:ring-0"
                />
            </div>
            <FieldError id={errorId} message={error} />
        </div>
    )
}

// ---------- Layout pieces ----------

type ItemCardProps = {
    index: number
    total: number
    title: string
    noun: string
    isDraft?: boolean
    onMove?: (direction: "up" | "down") => void
    onDelete: () => void
    children: React.ReactNode
}

// One card per list entry: position, title, reorder and delete live in the header.
export function ItemCard({ index, total, title, noun, isDraft, onMove, onDelete, children }: ItemCardProps){
    const t = useAdminTheme()
    const name = title.trim() || `Untitled ${noun}`
    return (
        <section aria-label={`${noun} ${index + 1}: ${name}`} className="rounded-xl border border-cyan-500/20 p-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
                <h3 className={`min-w-0 truncate text-base font-semibold ${t.heading}`}>
                    <span className="text-cyan-500">#{index + 1}</span> {name}
                    {isDraft && <span className={`ml-2 text-xs font-normal ${t.muted}`}>(not saved yet)</span>}
                </h3>
                <div className="flex shrink-0 items-center gap-1">
                    {onMove && (
                        <>
                            <button
                                type="button"
                                className={`${iconButton} text-cyan-500 ${t.hover}`}
                                onClick={() => onMove("up")}
                                disabled={index === 0}
                                aria-label={`Move ${name} up`}
                            >
                                <ArrowUp size={16} />
                            </button>
                            <button
                                type="button"
                                className={`${iconButton} text-cyan-500 ${t.hover}`}
                                onClick={() => onMove("down")}
                                disabled={index === total - 1}
                                aria-label={`Move ${name} down`}
                            >
                                <ArrowDown size={16} />
                            </button>
                        </>
                    )}
                    <button
                        type="button"
                        className={`${iconButton} text-red-500 hover:bg-red-500/10`}
                        onClick={onDelete}
                        aria-label={`Delete ${name}`}
                    >
                        <Trash size={16} />
                    </button>
                </div>
            </div>
            {children}
        </section>
    )
}

export function AddButton({ label, onClick }: { label: string; onClick: () => void }){
    return (
        <button type="button" className={secondaryButton} onClick={onClick}>
            <Plus size={15} aria-hidden="true" />
            <span>{label}</span>
        </button>
    )
}

export function LoadingState({ text }: { text: string }){
    return (
        <p className="flex items-center gap-2 p-6 text-sm text-gray-500" role="status">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            {text}
        </p>
    )
}

export function LoadErrorState({ message, onRetry }: { message: string; onRetry: () => void }){
    return (
        <div role="alert" className="flex flex-col gap-3 rounded-xl border border-red-500/30 p-5 text-sm lg:flex-row lg:items-center lg:justify-between">
            <p className="text-red-500">Could not load this section: {message}</p>
            <button type="button" className={secondaryButton} onClick={onRetry}>
                <RotateCw size={15} aria-hidden="true" />
                <span>Retry</span>
            </button>
        </div>
    )
}

export function EmptyState({ text }: { text: string }){
    const t = useAdminTheme()
    return <p className={`rounded-xl border border-dashed border-cyan-500/30 p-5 text-sm ${t.muted}`}>{text}</p>
}
