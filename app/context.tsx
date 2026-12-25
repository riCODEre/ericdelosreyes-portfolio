'use client'
import { createContext, useCallback, useContext, useEffect, useSyncExternalStore } from "react";

type ThemeMode = "light" | "dark"

type ThemeContextType = {
  themeMode: ThemeMode,
  setThemeMode: (mode: ThemeMode) => void,
  toggleTheme: () => void,
}

export const THEME_STORAGE_KEY = "theme"

export const ThemeContext = createContext<ThemeContextType | undefined>(undefined)

// The theme lives on <html class="dark">. layout.tsx sets it before first paint
// (saved choice, else the system preference), so there is no light/dark flash.
const listeners = new Set<() => void>()

function readTheme(): ThemeMode {
  return document.documentElement.classList.contains("dark") ? "dark" : "light"
}

function applyTheme(mode: ThemeMode) {
  const root = document.documentElement
  root.classList.toggle("dark", mode === "dark")
  root.style.colorScheme = mode
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function getStoredTheme(): ThemeMode | null {
  try {
    const value = window.localStorage.getItem(THEME_STORAGE_KEY)
    return value === "light" || value === "dark" ? value : null
  } catch {
    return null
  }
}

export const ThemeProvider = ({ children }: { children: React.ReactNode }) => {
  // Server render and hydration use "dark"; the real value is read right after.
  const themeMode = useSyncExternalStore<ThemeMode>(subscribe, readTheme, () => "dark")

  const setThemeMode = useCallback((mode: ThemeMode) => {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, mode)
    } catch {
      // Storage blocked (private mode): the choice still applies for this visit.
    }
    applyTheme(mode)
  }, [])

  const toggleTheme = useCallback(() => {
    setThemeMode(readTheme() === "light" ? "dark" : "light")
  }, [setThemeMode])

  // Follow the system setting live, until the visitor picks a theme themselves.
  useEffect(() => {
    const query = window.matchMedia("(prefers-color-scheme: light)")
    const onChange = () => {
      if (!getStoredTheme()) applyTheme(query.matches ? "light" : "dark")
    }
    query.addEventListener("change", onChange)
    return () => query.removeEventListener("change", onChange)
  }, [])

  return (
    <ThemeContext.Provider value={{ themeMode, setThemeMode, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}


export function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) throw new Error("useTheme must be used inside ThemeProvider")
  return context
}
