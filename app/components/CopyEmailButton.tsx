'use client'
import { useEffect, useState } from "react"
import { Check, Copy } from "lucide-react"

const COPIED_VISIBLE_MS = 2000

export default function CopyEmailButton({ email }: { email: string }) {
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!copied) return
    const timer = window.setTimeout(() => setCopied(false), COPIED_VISIBLE_MS)
    return () => window.clearTimeout(timer)
  }, [copied])

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(email)
      setCopied(true)
    } catch {
      // Clipboard blocked: the address is visible on the page to select by hand.
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={copyEmail}
        className="inline-flex items-center gap-2 px-3 py-1.5 text-sm border border-line text-muted hover:text-ink hover:border-accent/50 transition-colors cursor-pointer"
      >
        {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
        {copied ? "Copied" : "Copy email"}
      </button>
      <span role="status" className="sr-only">
        {copied ? "Email address copied" : ""}
      </span>
    </>
  )
}
