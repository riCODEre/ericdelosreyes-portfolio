'use client'
import { useEffect, useId, useRef, useState } from "react"
import { Menu, X } from "lucide-react"
import { OWNER_NAME, RESUME_URL } from "./constants"
import { useActiveSection } from "./hooks"
import ThemeToggle from "./ThemeToggle"
import type { NavItem, SectionId } from "./sections"

const DESKTOP_QUERY = "(min-width: 1024px)"

const ICON_BUTTON =
  "inline-flex items-center justify-center w-10 h-10 border border-accent/40 text-ink hover:border-accent transition-colors cursor-pointer"

/**
 * Fixed header: links to the shown sections (the one under the header is
 * highlighted), résumé, theme switch, and a menu below the lg breakpoint.
 */
export default function SiteHeader({ items, sectionIds }: { items: NavItem[]; sectionIds: SectionId[] }) {
  const activeId = useActiveSection(sectionIds)
  const [menuOpen, setMenuOpen] = useState(false)
  const menuId = useId()
  const headerRef = useRef<HTMLElement>(null)
  const menuButtonRef = useRef<HTMLButtonElement>(null)

  // Close the mobile menu on Escape, on a click outside the header, or when the
  // window grows past the mobile breakpoint.
  useEffect(() => {
    if (!menuOpen) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false)
        menuButtonRef.current?.focus()
      }
    }
    const onPointer = (event: PointerEvent) => {
      if (!headerRef.current?.contains(event.target as Node)) setMenuOpen(false)
    }
    const desktop = window.matchMedia(DESKTOP_QUERY)
    const onResize = () => {
      if (desktop.matches) setMenuOpen(false)
    }
    document.addEventListener("keydown", onKey)
    document.addEventListener("pointerdown", onPointer)
    desktop.addEventListener("change", onResize)
    return () => {
      document.removeEventListener("keydown", onKey)
      document.removeEventListener("pointerdown", onPointer)
      desktop.removeEventListener("change", onResize)
    }
  }, [menuOpen])

  const linkClass = (id: string) =>
    `transition-colors hover:text-accent ${activeId === id ? "text-accent" : "text-muted"}`

  return (
    <header
      ref={headerRef}
      className="fixed inset-x-0 top-0 z-50 border-b border-line bg-scrim backdrop-blur-sm font-mono text-sm"
    >
      <div className="flex items-center justify-between gap-6 h-16 px-5 lg:px-20">
        <a href="#top" className="uppercase text-ink text-lg font-bold tracking-tight">
          {OWNER_NAME}
        </a>

        <nav aria-label="Main" className="hidden lg:flex items-center gap-8">
          <ul className="flex items-center gap-8">
            {items.map((item) => (
              <li key={item.id}>
                <a
                  href={`#${item.id}`}
                  aria-current={activeId === item.id ? "location" : undefined}
                  className={linkClass(item.id)}
                >
                  {item.name}
                </a>
              </li>
            ))}
          </ul>
          <a
            href={RESUME_URL}
            download
            className="text-accent border border-accent/60 hover:border-accent px-3 py-2 transition-colors"
          >
            Résumé
            <span className="sr-only"> (PDF download)</span>
          </a>
          <ThemeToggle className={ICON_BUTTON} />
        </nav>

        <div className="flex lg:hidden items-center gap-3">
          <ThemeToggle className={ICON_BUTTON} />
          <button
            ref={menuButtonRef}
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-expanded={menuOpen}
            aria-controls={menuId}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            className={ICON_BUTTON}
          >
            {menuOpen ? <X size={16} aria-hidden="true" /> : <Menu size={16} aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Mobile menu: the one panel allowed to scroll on its own. */}
      <nav
        id={menuId}
        aria-label="Main"
        hidden={!menuOpen}
        className="lg:hidden border-t border-line bg-surface max-h-[calc(100dvh-4rem)] overflow-y-auto"
      >
        <ul className="flex flex-col px-5 py-3">
          {items.map((item) => (
            <li key={item.id}>
              <a
                href={`#${item.id}`}
                onClick={() => setMenuOpen(false)}
                aria-current={activeId === item.id ? "location" : undefined}
                className={`block py-3 text-base ${linkClass(item.id)}`}
              >
                {item.name}
              </a>
            </li>
          ))}
          <li className="pt-3 pb-2 border-t border-line mt-2">
            <a
              href={RESUME_URL}
              download
              onClick={() => setMenuOpen(false)}
              className="block py-3 text-base text-accent"
            >
              Download résumé (PDF)
            </a>
          </li>
        </ul>
      </nav>
    </header>
  )
}
