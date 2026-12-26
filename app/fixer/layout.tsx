import type { Metadata, Viewport } from "next"
import "./globals.css"
import { ThemeProvider } from "@/app/context"

/** The admin is private: never indexed, never followed. */
export const metadata: Metadata = {
  title: "Portfolio admin | Eric Delos Reyes",
  robots: { index: false, follow: false },
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#080a0c" },
  ],
  colorScheme: "dark light",
}

// Runs before the admin paints: saved theme, else the system preference (dark if unknown).
const themeInitScript = `(function(){var r=document.documentElement;try{var s=localStorage.getItem("theme");var m=s==="light"||s==="dark"?s:(window.matchMedia("(prefers-color-scheme: light)").matches?"light":"dark");r.classList.toggle("dark",m==="dark");r.style.colorScheme=m;}catch(e){r.classList.add("dark");}})();`

export default function FixerLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      <ThemeProvider>{children}</ThemeProvider>
    </>
  )
}
