'use client'
import { useEffect, useState, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import axios from "axios"
import { authApi } from "@/lib/api/admin"
import { apiClient } from "@/lib/api/client"
import { AUTH_PATH_PREFIX } from "@/lib/api/config"
import { isUnauthorized } from "@/lib/api/errors"
import { LOGIN_PATH, SESSION_EXPIRED_PARAM } from "../lib/session"
import { LoadingState } from "./ui"

type AuthState = "checking" | "ok" | "unreachable"

/**
 * Shows the dashboard only with a valid session cookie.
 * - Not logged in (401 from /auth/me): straight to the login page.
 * - Server unreachable: says so, instead of bouncing a logged-in owner to login.
 * - Any later 401 from a save/add/delete means the session expired: back to
 *   login with ?expired=1, instead of a "save failed" that can never succeed.
 */
export default function AuthGate({ children }: { children: ReactNode }) {
  const router = useRouter()
  const [authState, setAuthState] = useState<AuthState>("checking")

  useEffect(() => {
    const interceptorId = apiClient.interceptors.response.use(undefined, (error: unknown) => {
      const url = axios.isAxiosError(error) ? (error.config?.url ?? "") : ""
      if (isUnauthorized(error) && !url.startsWith(AUTH_PATH_PREFIX)) {
        router.replace(`${LOGIN_PATH}?${SESSION_EXPIRED_PARAM}=1`)
      }
      return Promise.reject(error)
    })
    return () => apiClient.interceptors.response.eject(interceptorId)
  }, [router])

  useEffect(() => {
    let mounted = true
    authApi
      .me()
      .then(() => {
        if (mounted) setAuthState("ok")
      })
      .catch((error: unknown) => {
        if (!mounted) return
        if (isUnauthorized(error)) router.replace(LOGIN_PATH)
        else setAuthState("unreachable")
      })
    return () => {
      mounted = false
    }
  }, [router])

  if (authState === "ok") return <>{children}</>

  return (
    <main className="min-h-screen bg-surface p-6 text-ink">
      {authState === "checking" ? (
        <LoadingState text="Checking your login…" />
      ) : (
        <p role="alert" className="p-6 text-sm text-muted">
          Could not reach the server to check your login. Refresh the page to try again.
        </p>
      )}
    </main>
  )
}
