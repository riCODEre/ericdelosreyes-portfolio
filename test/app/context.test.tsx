import { describe, expect, it, vi } from "vitest"
import { act, renderHook } from "@testing-library/react"
import type { ReactNode } from "react"
import { THEME_STORAGE_KEY, ThemeProvider, useTheme } from "@/app/context"
import { installMatchMedia } from "../helpers/browser"

const LIGHT_QUERY = "(prefers-color-scheme: light)"
const wrapper = ({ children }: { children: ReactNode }) => <ThemeProvider>{children}</ThemeProvider>

const isDark = () => document.documentElement.classList.contains("dark")

describe("ThemeProvider", () => {
  it("reads the theme from <html class>, which layout.tsx sets before paint", () => {
    installMatchMedia()
    document.documentElement.classList.add("dark")
    const { result } = renderHook(() => useTheme(), { wrapper })
    expect(result.current.themeMode).toBe("dark")
  })

  it("toggles the theme, applies it to <html> and saves the choice", () => {
    installMatchMedia()
    document.documentElement.classList.add("dark")
    const { result } = renderHook(() => useTheme(), { wrapper })

    act(() => result.current.toggleTheme())
    expect(result.current.themeMode).toBe("light")
    expect(isDark()).toBe(false)
    expect(document.documentElement.style.colorScheme).toBe("light")
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("light")

    act(() => result.current.toggleTheme())
    expect(result.current.themeMode).toBe("dark")
    expect(isDark()).toBe(true)
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark")
  })

  it("setThemeMode applies an explicit theme", () => {
    installMatchMedia()
    const { result } = renderHook(() => useTheme(), { wrapper })
    act(() => result.current.setThemeMode("dark"))
    expect(isDark()).toBe(true)
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark")
  })

  it("still switches the theme when storage is blocked", () => {
    installMatchMedia()
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked")
    })
    vi.spyOn(window.localStorage, "setItem").mockImplementation(() => {
      throw new Error("blocked")
    })
    const { result } = renderHook(() => useTheme(), { wrapper })
    act(() => result.current.setThemeMode("dark"))
    expect(isDark()).toBe(true)
  })

  it("follows the system theme live until the visitor picks one", () => {
    const media = installMatchMedia({ [LIGHT_QUERY]: false })
    document.documentElement.classList.add("dark")
    const { result } = renderHook(() => useTheme(), { wrapper })

    act(() => media.set(LIGHT_QUERY, true))
    expect(result.current.themeMode).toBe("light")
    expect(isDark()).toBe(false)

    // Once the visitor chooses, system changes no longer apply.
    act(() => result.current.setThemeMode("dark"))
    act(() => media.set(LIGHT_QUERY, true))
    expect(result.current.themeMode).toBe("dark")
  })
})

describe("useTheme", () => {
  it("throws outside the provider", () => {
    vi.spyOn(console, "error").mockImplementation(() => {})
    expect(() => renderHook(() => useTheme())).toThrow(/ThemeProvider/)
  })
})
