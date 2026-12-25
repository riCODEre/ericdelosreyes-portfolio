"use client"

import { ArrowLeft, Lock, Loader2 } from "lucide-react"
import Link from "next/link"
import { useState, useSyncExternalStore } from "react"
import { useRouter } from "next/navigation"
import axios from "axios"
import { describeApiError, isValidEmail, loginUser, SESSION_EXPIRED_PARAM } from "./services"
import { focusRing, primaryButton, TextInput, useAdminTheme } from "./dashboard/components/components"

const EMAIL_ID = "login-email"
const PASSWORD_ID = "login-password"

const subscribeToNothing = () => () => {}

function validate(email: string, password: string): Record<string, string> {
    const errors: Record<string, string> = {}
    if (!email.trim()) errors[EMAIL_ID] = "Enter your email."
    else if (!isValidEmail(email)) errors[EMAIL_ID] = "Enter a valid email."
    if (!password) errors[PASSWORD_ID] = "Enter your password."
    return errors
}

export default function Fixer(){
    const router = useRouter()
    const t = useAdminTheme()

    const [loginEmail, setLoginEmail] = useState<string>("")
    const [loginPass, setLoginPass] = useState<string>("")
    const [isLoggingIn, setIsLoggingIn] = useState<boolean>(false)
    const [errorMessage, setErrorMessage] = useState<string>("")
    const [showErrors, setShowErrors] = useState<boolean>(false)

    const [hasAttempted, setHasAttempted] = useState<boolean>(false)
    // The dashboard sends an expired session here with ?expired=1; say why
    // until the owner tries again. Server render has no URL, so it reads false.
    const sessionExpired = useSyncExternalStore(
        subscribeToNothing,
        () => new URLSearchParams(window.location.search).has(SESSION_EXPIRED_PARAM),
        () => false,
    )
    const shownError = errorMessage || (sessionExpired && !hasAttempted ? "Your session expired. Please log in again." : "")

    const errors = showErrors ? validate(loginEmail, loginPass) : {}

    async function handleLogin(e: React.FormEvent){
        e.preventDefault()
        if (isLoggingIn) return

        const validationErrors = validate(loginEmail, loginPass)
        if (Object.keys(validationErrors).length > 0) {
            setShowErrors(true)
            document.getElementById(Object.keys(validationErrors)[0])?.focus()
            return
        }

        setErrorMessage("")
        setHasAttempted(true)
        setIsLoggingIn(true)
        try {
            await loginUser(loginEmail.trim(), loginPass)
            router.push("/fixer/dashboard")
        } catch (error) {
            console.error("Login error:", error)
            if (axios.isAxiosError(error) && error.response?.status === 400) {
                setErrorMessage("Wrong email or password.")
            } else {
                setErrorMessage(describeApiError(error, "Login failed. Please try again."))
            }
            setIsLoggingIn(false)
        }
    }

    return (
        <main className={`flex min-h-screen w-full flex-col items-center justify-center gap-8 px-5 py-10 ${t.page}`}>
            <div className="flex flex-col items-center gap-2 text-center">
                <span className="rounded-xl border border-cyan-500/40 bg-cyan-500/10 p-5" aria-hidden="true">
                    <Lock className="h-7 w-7 text-cyan-500" />
                </span>
                <h1 className="mt-2 font-mono text-3xl font-bold lowercase"><span className="text-cyan-500">Admin</span>.Login()</h1>
                <p className={`text-sm ${t.muted}`}>Portfolio Management System</p>
            </div>
            <form onSubmit={handleLogin} noValidate className="w-full max-w-sm space-y-5 rounded-xl border border-cyan-500/40 p-6 lg:p-8">
                <TextInput
                    id={EMAIL_ID}
                    type="email"
                    label="Email"
                    autoComplete="username"
                    value={loginEmail}
                    onChange={setLoginEmail}
                    error={errors[EMAIL_ID]}
                />
                <TextInput
                    id={PASSWORD_ID}
                    type="password"
                    label="Password"
                    autoComplete="current-password"
                    value={loginPass}
                    onChange={setLoginPass}
                    error={errors[PASSWORD_ID]}
                />
                {shownError && (
                    <p className="text-center text-sm text-red-500" role="alert">{shownError}</p>
                )}
                <button type="submit" disabled={isLoggingIn} aria-busy={isLoggingIn} className={`${primaryButton} w-full py-3`}>
                    {isLoggingIn && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                    <span>{isLoggingIn ? "Logging in…" : "Log in"}</span>
                </button>
            </form>

            <Link href="/" className={`inline-flex items-center gap-1 rounded text-sm text-cyan-500 hover:underline ${focusRing}`}>
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Back to portfolio</span>
            </Link>
        </main>
    )
}
