'use client'
import { Moon, Sun } from "lucide-react"
import { useTheme } from "@/app/context"

/** Light/dark switch shared by the site header and the admin. The icon shows the current theme. */
export default function ThemeToggle({ className, iconSize = 16 }: { className: string; iconSize?: number }) {
  const { themeMode, toggleTheme } = useTheme()
  const nextTheme = themeMode === "light" ? "dark" : "light"
  const Icon = themeMode === "light" ? Sun : Moon
  return (
    <button type="button" onClick={toggleTheme} aria-label={`Switch to ${nextTheme} theme`} className={className}>
      <Icon size={iconSize} aria-hidden="true" />
    </button>
  )
}
