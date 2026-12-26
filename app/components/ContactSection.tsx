import { Github, Linkedin } from "lucide-react"
import { SOCIAL_LINKS } from "./constants"
import CopyEmailButton from "./CopyEmailButton"
import { ExternalAnchor, SectionHeading } from "./ui"

const ICON_LINK =
  "inline-flex items-center justify-center w-12 h-12 border border-accent/50 text-ink hover:border-accent hover:text-accent transition-colors"

/** Always shown. Without an email (hero failed to load) it keeps the social links. */
export default function ContactSection({ index, email }: { index: number; email: string }) {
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

        {email && (
          <div className="flex flex-col items-center gap-5">
            <a
              href={`mailto:${email}`}
              className="btn-primary inline-flex items-center font-mono uppercase text-lg text-black px-10 py-4"
            >
              Send_Message&#40;&#41;
            </a>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <span className="font-mono text-ink select-all">{email}</span>
              <CopyEmailButton email={email} />
            </div>
          </div>
        )}

        <ul className="flex items-center gap-5">
          <li>
            <ExternalAnchor href={SOCIAL_LINKS.github} className={ICON_LINK} aria-label="GitHub profile (opens in a new tab)">
              <Github aria-hidden="true" />
            </ExternalAnchor>
          </li>
          <li>
            <ExternalAnchor href={SOCIAL_LINKS.linkedin} className={ICON_LINK} aria-label="LinkedIn profile (opens in a new tab)">
              <Linkedin aria-hidden="true" />
            </ExternalAnchor>
          </li>
        </ul>
      </div>
    </section>
  )
}
