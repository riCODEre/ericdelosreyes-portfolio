'use client'
import { useState, type ComponentType, type ElementType } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Award, Briefcase, Code, ExternalLink, FolderOpen, Home, Quote, SquareArrowRightExit, User } from "lucide-react"
import { authApi } from "@/lib/api/admin"
import ThemeToggle from "@/app/components/ThemeToggle"
import { LOGIN_PATH } from "../lib/session"
import type { EditorProps } from "../lib/types"
import { setUrlParams, useUrlParam } from "../lib/useUrlParam"
import ConfirmDialog from "./ConfirmDialog"
import AboutEditor from "./editors/AboutEditor"
import CertificationsEditor from "./editors/CertificationsEditor"
import ExperienceEditor from "./editors/ExperienceEditor"
import HeroEditor from "./editors/HeroEditor"
import ProjectsEditor from "./editors/ProjectsEditor"
import RecommendationsEditor from "./editors/RecommendationsEditor"
import SkillsEditor from "./editors/SkillsEditor"
import { FILTER_PARAM, SEARCH_PARAM } from "./ListEditor"
import { focusRing } from "./ui"

type AdminSection = {
  id: string
  name: string
  Icon: ElementType
  Editor: ComponentType<EditorProps>
}

/** Same order as the home page. The open section is kept in the URL (?section=projects). */
const SECTIONS: AdminSection[] = [
  { id: "hero", name: "Hero", Icon: Home, Editor: HeroEditor },
  { id: "about", name: "About", Icon: User, Editor: AboutEditor },
  { id: "experience", name: "Experience", Icon: Briefcase, Editor: ExperienceEditor },
  { id: "skills", name: "Skills", Icon: Code, Editor: SkillsEditor },
  { id: "projects", name: "Projects", Icon: FolderOpen, Editor: ProjectsEditor },
  { id: "certifications", name: "Certifications", Icon: Award, Editor: CertificationsEditor },
  { id: "recommendations", name: "Recommendations", Icon: Quote, Editor: RecommendationsEditor },
]

const SECTION_PARAM = "section"

type PendingLeave = { type: "section"; section: AdminSection } | { type: "logout" }

const navItem = `flex items-center gap-3 rounded-lg px-3 py-2 text-sm lg:w-full ${focusRing}`
const quietItem = "border border-transparent text-muted hover:bg-ink/10"

/**
 * The dashboard: side menu (top bar below lg), the open section's editor, and
 * the "discard unsaved changes?" modal before switching section or logging out.
 */
export default function AdminShell() {
  const router = useRouter()
  const [sectionId] = useUrlParam(SECTION_PARAM)
  const current = SECTIONS.find((section) => section.id === sectionId) ?? SECTIONS[0]
  // Reported by the open editor; used to ask before discarding unsaved edits.
  const [isDirty, setIsDirty] = useState<boolean>(false)
  const [pendingLeave, setPendingLeave] = useState<PendingLeave | null>(null)
  const [isLoggingOut, setIsLoggingOut] = useState<boolean>(false)

  async function logout() {
    if (isLoggingOut) return
    setIsLoggingOut(true)
    try {
      await authApi.logout()
    } catch {
      // The cookie may already be gone; the login page is the right place either way.
    } finally {
      router.push(LOGIN_PATH)
    }
  }

  function leave(action: PendingLeave) {
    if (action.type === "section") {
      // A new section starts with no search or filter.
      setUrlParams({ [SECTION_PARAM]: action.section.id, [SEARCH_PARAM]: "", [FILTER_PARAM]: "" })
    } else {
      void logout()
    }
  }

  function requestLeave(action: PendingLeave) {
    if (action.type === "section" && action.section.id === current.id) return
    if (isDirty) {
      setPendingLeave(action)
      return
    }
    leave(action)
  }

  return (
    <div className="flex min-h-screen w-full flex-col bg-surface text-ink lg:flex-row">
      <aside className="flex flex-col border-b border-accent/20 font-mono lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:shrink-0 lg:justify-between lg:border-b-0 lg:border-r">
        <div>
          <div className="flex items-center justify-between border-b border-accent/20 p-5">
            <div>
              <p className="text-xl font-bold"><span className="text-accent">admin</span>.panel</p>
              <p className="text-xs text-muted">Portfolio CMS</p>
            </div>
            <ThemeToggle iconSize={15} className={`cursor-pointer rounded-lg border border-accent/20 p-2 hover:bg-ink/10 ${focusRing}`} />
          </div>
          <nav aria-label="Sections" className="p-3 lg:p-4">
            <ul className="flex flex-wrap gap-1 lg:flex-col">
              {SECTIONS.map((section) => {
                const active = current.id === section.id
                return (
                  <li key={section.id}>
                    <button
                      type="button"
                      onClick={() => requestLeave({ type: "section", section })}
                      aria-current={active ? "page" : undefined}
                      className={`${navItem} cursor-pointer ${active ? "border border-accent/30 bg-accent/10 text-accent" : quietItem}`}
                    >
                      <section.Icon className="h-4 w-4" aria-hidden="true" />
                      <span>{section.name}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </nav>
        </div>
        <div className="flex flex-wrap gap-1 border-t border-accent/20 p-3 lg:flex-col lg:p-4">
          <Link href="/" target="_blank" rel="noopener noreferrer" className={`${navItem} ${quietItem}`}>
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
            <span>View site</span>
            <span className="sr-only">(opens in a new tab)</span>
          </Link>
          <button
            type="button"
            onClick={() => requestLeave({ type: "logout" })}
            disabled={isLoggingOut}
            className={`${navItem} cursor-pointer text-danger hover:bg-danger/10 disabled:opacity-60`}
          >
            <SquareArrowRightExit className="h-4 w-4" aria-hidden="true" />
            <span>{isLoggingOut ? "Logging out…" : "Log out"}</span>
          </button>
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        <current.Editor key={current.id} onDirtyChange={setIsDirty} />
      </div>
      <ConfirmDialog
        open={pendingLeave !== null}
        title="Discard unsaved changes?"
        message={`You have unsaved changes in ${current.name}. ${pendingLeave?.type === "logout" ? "Logging out" : "Leaving this section"} now discards them.`}
        confirmLabel="Discard"
        cancelLabel="Keep editing"
        onConfirm={() => {
          const action = pendingLeave
          setPendingLeave(null)
          if (action) leave(action)
        }}
        onCancel={() => setPendingLeave(null)}
      />
    </div>
  )
}
