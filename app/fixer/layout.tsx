import type { Metadata } from "next"

/** The admin is private: never indexed, never followed. */
export const metadata: Metadata = {
  title: "Portfolio admin",
  robots: { index: false, follow: false },
}

export default function FixerLayout({ children }: { children: React.ReactNode }) {
  return children
}
