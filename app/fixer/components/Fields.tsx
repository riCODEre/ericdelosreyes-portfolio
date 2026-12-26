'use client'
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react"
import { Info, Search, X } from "lucide-react"
import { focusRing } from "./ui"

/*
 * Form controls: label above the field, the problem in red right under it,
 * and any extra note behind the "i" button beside the label (never a grey
 * line under the field).
 */

const inputBase =
  "w-full rounded-lg border border-line-strong bg-field px-3 py-2 text-sm text-ink focus:outline-none focus:border-accent focus-visible:ring-2 focus-visible:ring-accent/40 disabled:opacity-60"
const invalid = "border-danger"

/** True when the element got focus from the keyboard (not a tap or a click). */
function keyboardFocus(element: Element): boolean {
  try {
    return element.matches(":focus-visible")
  } catch {
    return false
  }
}

/**
 * The "i" button beside a label. The note opens on mouse hover, on keyboard
 * focus, or on tap, and closes on Escape, blur, or a click elsewhere.
 */
export function InfoButton({ label, text }: { label: string; text: string }) {
  const [open, setOpen] = useState(false)
  const noteId = useId()
  const wrapperRef = useRef<HTMLSpanElement>(null)
  const hovered = useRef(false)

  useEffect(() => {
    if (!open) return
    function handlePointer(event: PointerEvent) {
      if (!wrapperRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener("pointerdown", handlePointer)
    return () => document.removeEventListener("pointerdown", handlePointer)
  }, [open])

  return (
    <span ref={wrapperRef} className="relative inline-flex">
      <button
        type="button"
        aria-label={`About ${label}`}
        aria-expanded={open}
        aria-describedby={open ? noteId : undefined}
        onClick={() => setOpen((current) => (hovered.current ? true : !current))}
        onPointerEnter={(event) => {
          if (event.pointerType === "mouse") {
            hovered.current = true
            setOpen(true)
          }
        }}
        onPointerLeave={(event) => {
          if (event.pointerType === "mouse") {
            hovered.current = false
            setOpen(false)
          }
        }}
        onFocus={(event) => {
          if (keyboardFocus(event.currentTarget)) setOpen(true)
        }}
        onBlur={() => setOpen(false)}
        onKeyDown={(event) => {
          if (event.key === "Escape") setOpen(false)
        }}
        // 20px glyph box keeps labels with and without notes the same height; the ::before pad makes a 40px tap target.
        className={`relative inline-flex h-5 w-5 items-center justify-center rounded-full text-muted hover:text-accent cursor-pointer before:absolute before:-inset-2.5 before:content-[''] ${focusRing}`}
      >
        <Info size={14} aria-hidden="true" />
      </button>
      {open && (
        <span
          id={noteId}
          role="tooltip"
          className="absolute left-0 top-6 z-20 w-64 max-w-[calc(100vw-2.5rem)] rounded-lg border border-accent/30 bg-surface p-3 text-xs font-normal normal-case text-muted shadow-lg"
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

export function FieldLabel({ htmlFor, text, required, info }: FieldLabelProps) {
  return (
    <span className="flex items-center gap-1.5">
      <label htmlFor={htmlFor} className="text-sm font-medium text-ink">
        {text}
        {required && <span className="text-danger" aria-hidden="true"> *</span>}
      </label>
      {info && <InfoButton label={text} text={info} />}
    </span>
  )
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null
  return <p id={id} className="text-xs text-danger">{message}</p>
}

/** aria props tying a control to its error message. */
function errorProps(id: string, error?: string) {
  return {
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error ? `${id}-error` : undefined,
  } as const
}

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

export function TextInput({ id, label, value, onChange, type = "text", required, info, error, min, max, list, autoComplete, className = "" }: TextInputProps) {
  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      <FieldLabel htmlFor={id} text={label} required={required} info={info} />
      <input
        id={id}
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        required={required}
        aria-required={required}
        {...errorProps(id, error)}
        min={min}
        max={max}
        list={list}
        autoComplete={autoComplete}
        inputMode={type === "number" ? "numeric" : undefined}
        className={`${inputBase} ${error ? invalid : ""}`}
      />
      <FieldError id={`${id}-error`} message={error} />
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

/** Grows with its content instead of scrolling inside the page. */
export function TextAreaInput({ id, label, value, onChange, required, info, error, minRows = 3, className = "" }: TextAreaInputProps) {
  const ref = useRef<HTMLTextAreaElement>(null)

  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return
    element.style.height = "auto"
    element.style.height = `${element.scrollHeight + 2}px`
  }, [value])

  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      <FieldLabel htmlFor={id} text={label} required={required} info={info} />
      <textarea
        ref={ref}
        id={id}
        rows={minRows}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        required={required}
        aria-required={required}
        {...errorProps(id, error)}
        className={`${inputBase} resize-none overflow-hidden leading-relaxed ${error ? invalid : ""}`}
      />
      <FieldError id={`${id}-error`} message={error} />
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

/** Tag list: type and press Enter (or comma) to add; each chip has its own remove button. */
export function ChipInput({ id, label, values, onChange, info = "Type a skill and press Enter or comma to add it.", error, required }: ChipInputProps) {
  const [draft, setDraft] = useState("")

  /** Adds one or more typed values, skipping blanks and case-insensitive duplicates. */
  const addValues = (incoming: string[]) => {
    const next = [...values]
    for (const raw of incoming) {
      const value = raw.trim()
      if (value && !next.some((existing) => existing.toLowerCase() === value.toLowerCase())) next.push(value)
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
      <div className={`flex flex-wrap items-center gap-2 rounded-lg border border-line-strong bg-field px-2 py-2 text-ink focus-within:border-accent ${error ? invalid : ""}`}>
        {values.map((value, index) => (
          <span key={`${value}-${index}`} className="inline-flex items-center gap-1 rounded-md border border-accent/30 bg-accent/10 py-0.5 pl-2 pr-1 text-sm">
            {value}
            <button
              type="button"
              aria-label={`Remove ${value}`}
              onClick={() => onChange(values.filter((_, i) => i !== index))}
              className={`inline-flex h-5 w-5 items-center justify-center rounded text-muted hover:text-danger cursor-pointer ${focusRing}`}
            >
              <X size={12} aria-hidden="true" />
            </button>
          </span>
        ))}
        <input
          id={id}
          value={draft}
          onChange={(event) => {
            const next = event.target.value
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
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault()
              commit()
            }
          }}
          onBlur={commit}
          {...errorProps(id, error)}
          className="min-w-32 flex-1 border-0 bg-transparent px-1 py-0.5 text-sm shadow-none outline-none ring-0 focus:outline-none focus:ring-0"
        />
      </div>
      <FieldError id={`${id}-error`} message={error} />
    </div>
  )
}

/**
 * The search box (owner rule): short label on top, no example text, no Clear
 * button, magnifier inside at the right end. The list filters as you type;
 * the magnifier just puts the cursor in the box.
 */
export function SearchInput({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const id = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium text-ink">{label}</label>
      <div className="relative">
        <input
          ref={inputRef}
          id={id}
          type="search"
          value={value}
          autoComplete="off"
          onChange={(event) => onChange(event.target.value)}
          className={`${inputBase} pr-10 [&::-webkit-search-cancel-button]:hidden`}
        />
        {/* Mouse affordance only: typing already filters, so it stays out of the tab order. */}
        <button
          type="button"
          aria-hidden="true"
          tabIndex={-1}
          onClick={() => inputRef.current?.focus()}
          className="absolute inset-y-0 right-0 inline-flex w-10 items-center justify-center rounded-r-lg text-muted hover:text-accent cursor-pointer"
        >
          <Search size={16} aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}

/** Plain select with an "All" first option (empty value). Applies at once. */
export function SelectFilter({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (value: string) => void }) {
  const id = useId()
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium text-ink">{label}</label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={`${inputBase} cursor-pointer`}
      >
        <option value="">All</option>
        {options.map((option) => (
          <option key={option} value={option}>{option}</option>
        ))}
      </select>
    </div>
  )
}
