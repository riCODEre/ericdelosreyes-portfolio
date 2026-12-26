import { OWNER_NAME } from "./constants"

export default function SiteFooter() {
  return (
    <footer className="border-t border-line bg-surface py-6 px-5 text-center text-sm text-muted">
      <p>
        © <span suppressHydrationWarning>{new Date().getFullYear()}</span> {OWNER_NAME}. All rights reserved.
      </p>
    </footer>
  )
}
