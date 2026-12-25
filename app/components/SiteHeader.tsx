'use client'
import { useEffect, useId, useRef, useState } from "react"
import { Menu, Moon, Sun, X } from "lucide-react"
import { useTheme } from "../context"
import { RESUME_URL } from "./constants"

export type NavItem = { name: string; id: string }

export default function SiteHeader({ items, activeId }: { items: NavItem[]; activeId: string | null }) {
  const { themeMode, toggleTheme } = useTheme()
  const [menuOpen, setMenuOpen] = useState(false)
  const menuId = useId()
  const headerRef = useRef<HTMLElement>(null)
  const menuButtonRef = useRef<HTMLButtonElement>(null)

  const nextTheme = themeMode === "light" ? "dark" : "light"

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
    const desktop = window.matchMedia("(min-width: 1024px)")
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

  const iconButton =
    "inline-flex items-center justify-center w-10 h-10 border border-accent/40 text-ink hover:border-accent transition-colors cursor-pointer"

  return (
    <header
      ref={headerRef}
      className="fixed inset-x-0 top-0 z-50 border-b border-line bg-scrim backdrop-blur-sm font-mono text-sm"
    >
      <div className="flex items-center justify-between gap-6 h-16 px-5 lg:px-20">
        <a href="#top" className="uppercase text-ink text-lg font-bold tracking-tight">
          Eric Delos Reyes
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
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${nextTheme} theme`}
            className={iconButton}
          >
            {themeMode === "light" ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
          </button>
        </nav>

        <div className="flex lg:hidden items-center gap-3">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${nextTheme} theme`}
            className={iconButton}
          >
            {themeMode === "light" ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
          </button>
          <button
            ref={menuButtonRef}
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-expanded={menuOpen}
            aria-controls={menuId}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            className={iconButton}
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
