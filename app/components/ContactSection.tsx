'use client'
import { useEffect, useState } from "react"
import { Check, Copy, Github, Linkedin } from "lucide-react"
import { SOCIAL_LINKS } from "./constants"
import { ExternalAnchor, SectionHeading, SkeletonBlock } from "./ui"

export default function ContactSection({
  index,
  email,
  loading,
}: {
  index: number
  email: string
  loading: boolean
}) {
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!copied) return
    const timer = window.setTimeout(() => setCopied(false), 2000)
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

  const iconLink =
    "inline-flex items-center justify-center w-12 h-12 border border-accent/50 text-ink hover:border-accent hover:text-accent transition-colors"

  return (
    <section
      id="contact"
      aria-labelledby="contact-title"
      className="scroll-mt-20 px-5 lg:px-20 py-24 lg:py-32 bg-raised border-t border-line"
    >
      <div className="flex flex-col items-center text-center gap-10">
        <SectionHeading id="contact-title" index={index} title="Contact" center />
        <p className="text-lg lg:text-xl text-muted max-w-2xl">
          Ready to connect? Whether it&apos;s a project, collaboration, or just a conversation about tech — my inbox
          is always open.
        </p>

        {loading ? (
          <SkeletonBlock className="h-14 w-64" />
        ) : (
          email && (
            <div className="flex flex-col items-center gap-5">
              <a
                href={`mailto:${email}`}
                className="btn-primary inline-flex items-center font-mono uppercase text-lg text-black px-10 py-4"
              >
                Send_Message&#40;&#41;
              </a>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <span className="font-mono text-ink select-all">{email}</span>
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
              </div>
            </div>
          )
        )}

        <ul className="flex items-center gap-5">
          <li>
            <ExternalAnchor href={SOCIAL_LINKS.github} className={iconLink} aria-label="GitHub profile (opens in a new tab)">
              <Github aria-hidden="true" />
            </ExternalAnchor>
          </li>
          <li>
            <ExternalAnchor
              href={SOCIAL_LINKS.linkedin}
              className={iconLink}
              aria-label="LinkedIn profile (opens in a new tab)"
            >
              <Linkedin aria-hidden="true" />
            </ExternalAnchor>
          </li>
        </ul>
      </div>
    </section>
  )
}
