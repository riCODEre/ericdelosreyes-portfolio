"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Quote, Award, FolderOpen, Code, Briefcase, User, Home, SquareArrowRightExit, Moon, Sun, ExternalLink } from "lucide-react"
import { useTheme } from "../../context"
import { Menu } from "./type"
import About from "./components/about"
import Certifications from "./components/certs"
import Experience from "./components/exp"
import Hero from "./components/hero"
import Projects from "./components/projects"
import Recommendations from "./components/recs"
import Skills from "./components/skills"
import ConfirmDialog from "./components/confirm-dialog"
import { focusRing, useAdminTheme } from "./components/components"
import { logoutUser } from "../services"

const MENU: Menu[] = [
    { name: "Hero", Icon: Home, Comp: Hero },
    { name: "About", Icon: User, Comp: About },
    { name: "Experience", Icon: Briefcase, Comp: Experience },
    { name: "Skills", Icon: Code, Comp: Skills },
    { name: "Projects", Icon: FolderOpen, Comp: Projects },
    { name: "Certifications", Icon: Award, Comp: Certifications },
    { name: "Recommendations", Icon: Quote, Comp: Recommendations },
]

type PendingLeave = { type: "section"; item: Menu } | { type: "logout" }

export default function Dashboard(){
    const router = useRouter()
    const { themeMode, toggleTheme } = useTheme()
    const t = useAdminTheme()

    const [current, setCurrent] = useState<Menu>(MENU[0])
    // Reported by the open editor; used to ask before discarding unsaved edits.
    const [isDirty, setIsDirty] = useState<boolean>(false)
    const [pendingLeave, setPendingLeave] = useState<PendingLeave | null>(null)
    const [isLoggingOut, setIsLoggingOut] = useState<boolean>(false)

    async function logout() {
        if (isLoggingOut) return
        setIsLoggingOut(true)
        try {
            await logoutUser()
        } catch (error) {
            console.error("Logout error:", error)
        } finally {
            router.push("/fixer")
        }
    }

    function leave(action: PendingLeave) {
        if (action.type === "section") {
            setCurrent(action.item)
        } else {
            void logout()
        }
    }

    function requestLeave(action: PendingLeave) {
        if (action.type === "section" && action.item.name === current.name) return
        if (isDirty) {
            setPendingLeave(action)
            return
        }
        leave(action)
    }

    const navItem = `flex items-center gap-3 rounded-lg px-3 py-2 text-sm lg:w-full ${focusRing}`

    return (
        <div className={`flex min-h-screen w-full flex-col lg:flex-row ${t.page}`}>
            <aside className="flex flex-col border-b border-cyan-500/20 font-mono lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:shrink-0 lg:justify-between lg:border-b-0 lg:border-r">
                <div>
                    <div className="flex items-center justify-between border-b border-cyan-500/20 p-5">
                        <div>
                            <p className="text-xl font-bold"><span className="text-cyan-500">admin</span>.panel</p>
                            <p className={`text-xs ${t.muted}`}>Portfolio CMS</p>
                        </div>
                        <button
                            type="button"
                            onClick={toggleTheme}
                            aria-label={themeMode === "light" ? "Switch to dark theme" : "Switch to light theme"}
                            className={`cursor-pointer rounded-lg border border-cyan-500/20 p-2 ${t.hover} ${focusRing}`}
                        >
                            {themeMode === "light" ? <Moon size={15} aria-hidden="true" /> : <Sun size={15} aria-hidden="true" />}
                        </button>
                    </div>
                    <nav aria-label="Sections" className="p-3 lg:p-4">
                        <ul className="flex flex-wrap gap-1 lg:flex-col">
                            {MENU.map((item) => {
                                const active = current.name === item.name
                                return (
                                    <li key={item.name}>
                                        <button
                                            type="button"
                                            onClick={() => requestLeave({ type: "section", item })}
                                            aria-current={active ? "page" : undefined}
                                            className={`${navItem} cursor-pointer ${active ? "border border-cyan-500/30 bg-cyan-500/10 text-cyan-500" : `border border-transparent ${t.muted} ${t.hover}`}`}
                                        >
                                            <item.Icon className="h-4 w-4" aria-hidden="true" />
                                            <span>{item.name}</span>
                                        </button>
                                    </li>
                                )
                            })}
                        </ul>
                    </nav>
                </div>
                <div className="flex flex-wrap gap-1 border-t border-cyan-500/20 p-3 lg:flex-col lg:p-4">
                    <Link href="/" target="_blank" rel="noopener noreferrer" className={`${navItem} ${t.muted} ${t.hover}`}>
                        <ExternalLink className="h-4 w-4" aria-hidden="true" />
                        <span>View site</span>
                        <span className="sr-only">(opens in a new tab)</span>
                    </Link>
                    <button
                        type="button"
                        onClick={() => requestLeave({ type: "logout" })}
                        disabled={isLoggingOut}
                        className={`${navItem} cursor-pointer text-red-500 hover:bg-red-500/10 disabled:opacity-60`}
                    >
                        <SquareArrowRightExit className="h-4 w-4" aria-hidden="true" />
                        <span>{isLoggingOut ? "Logging out…" : "Log out"}</span>
                    </button>
                </div>
            </aside>
            <div className="min-w-0 flex-1">
                <current.Comp key={current.name} onDirtyChange={setIsDirty} />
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
