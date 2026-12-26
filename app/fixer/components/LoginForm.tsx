'use client'
import { useState } from "react"
import { useRouter } from "next/navigation"
import { ArrowLeft, Loader2, Lock } from "lucide-react"
import { authApi } from "@/lib/api/admin"
import { describeApiError, errorStatus } from "@/lib/api/errors"
import { DASHBOARD_PATH, SESSION_EXPIRED_PARAM } from "../lib/session"
import type { FieldErrors } from "../lib/types"
import { useUrlParam } from "../lib/useUrlParam"
import { isValidEmail } from "../lib/validation"
import { TextInput } from "./Fields"
import { focusRing, primaryButton } from "./ui"

const EMAIL_ID = "login-email"
const PASSWORD_ID = "login-password"

function validate(email: string, password: string): FieldErrors {
  const errors: FieldErrors = {}
  if (!email.trim()) errors[EMAIL_ID] = "Enter your email."
  else if (!isValidEmail(email)) errors[EMAIL_ID] = "Enter a valid email."
  if (!password) errors[PASSWORD_ID] = "Enter your password."
  return errors
}

export default function LoginForm() {
  const router = useRouter()
  const [email, setEmail] = useState<string>("")
  const [password, setPassword] = useState<string>("")
  const [isLoggingIn, setIsLoggingIn] = useState<boolean>(false)
  const [errorMessage, setErrorMessage] = useState<string>("")
  const [showErrors, setShowErrors] = useState<boolean>(false)
  const [hasAttempted, setHasAttempted] = useState<boolean>(false)
  // The dashboard sends an expired session here with ?expired=1; say why until the owner tries again.
  const [expiredFlag] = useUrlParam(SESSION_EXPIRED_PARAM)
  const shownError = errorMessage || (expiredFlag && !hasAttempted ? "Your session expired. Please log in again." : "")

  const errors = showErrors ? validate(email, password) : {}

  async function handleLogin(event: React.FormEvent) {
    event.preventDefault()
    if (isLoggingIn) return

    const validationErrors = validate(email, password)
    const firstError = Object.keys(validationErrors)[0]
    if (firstError) {
      setShowErrors(true)
      document.getElementById(firstError)?.focus()
      return
    }

    setErrorMessage("")
    setHasAttempted(true)
    setIsLoggingIn(true)
    try {
      await authApi.login(email.trim(), password)
      router.push(DASHBOARD_PATH)
    } catch (error) {
      setErrorMessage(
        errorStatus(error) === 400 ? "Wrong email or password." : describeApiError(error, "Login failed. Please try again."),
      )
      setIsLoggingIn(false)
    }
  }

  return (
    <main className="flex min-h-screen w-full flex-col items-center justify-center gap-8 bg-surface px-5 py-10 text-ink">
      <div className="flex flex-col items-center gap-2 text-center">
        <span className="rounded-xl border border-accent/40 bg-accent/10 p-5" aria-hidden="true">
          <Lock className="h-7 w-7 text-accent" />
        </span>
        <h1 className="mt-2 font-mono text-3xl font-bold lowercase"><span className="text-accent">Admin</span>.Login()</h1>
        <p className="text-sm text-muted">Portfolio Management System</p>
      </div>
      <form onSubmit={handleLogin} noValidate className="w-full max-w-sm space-y-5 rounded-xl border border-accent/40 p-6 lg:p-8">
        <TextInput id={EMAIL_ID} type="email" label="Email" autoComplete="username" value={email} onChange={setEmail} error={errors[EMAIL_ID]} />
        <TextInput id={PASSWORD_ID} type="password" label="Password" autoComplete="current-password" value={password} onChange={setPassword} error={errors[PASSWORD_ID]} />
        {shownError && (
          <p className="text-center text-sm text-danger" role="alert">{shownError}</p>
        )}
        <button type="submit" disabled={isLoggingIn} aria-busy={isLoggingIn} className={`${primaryButton} w-full py-3`}>
          {isLoggingIn && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          <span>{isLoggingIn ? "Logging in…" : "Log in"}</span>
        </button>
      </form>

      {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- a full page load, so the admin's styles never carry over onto the landing page */}
      <a href="/" className={`inline-flex items-center gap-1 rounded text-sm text-accent hover:underline ${focusRing}`}>
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Back to portfolio</span>
      </a>
    </main>
  )
}
