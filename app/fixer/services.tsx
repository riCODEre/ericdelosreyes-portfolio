import axios from "axios";
import { apiClient } from "@/app/services";

export const loginUser = async (email: string, password: string) => {
    try {
        const response = await apiClient.post("/auth/login", {
            email,
            password
        });
        return response.data.message;
    } catch (error) {
        console.error("Login failed:", error);
        throw error;
    }
}

export const logoutUser = async () => {
    try {
        const response = await apiClient.post("/auth/logout");
        return response.data.message;
    } catch (error) {
        console.error("Logout failed:", error);
        throw error;
    }
}

// Query flag the dashboard adds when it sends an expired session back to the login page.
export const SESSION_EXPIRED_PARAM = "expired"

export const LOAD_FAILED_SAVE_MESSAGE = "This section did not load, so saving is blocked. Refresh the page."

export function isUnauthorized(error: unknown): boolean {
    return axios.isAxiosError(error) && error.response?.status === 401
}

export function isNotFound(error: unknown): boolean {
    return axios.isAxiosError(error) && error.response?.status === 404
}

type ValidationIssue = { loc?: (string | number)[]; msg?: string }

// Turns an API failure into a message the owner can act on.
export function describeApiError(error: unknown, fallback: string): string {
    if (!axios.isAxiosError(error)) return fallback

    if (!error.response) {
        if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
            return "The server took too long to respond. Refresh to check what was saved."
        }
        return "Could not reach the server. Check your connection and try again."
    }

    const { status, data } = error.response
    const detail: unknown = data?.detail
    if (status === 401) return "Your session expired. Redirecting to login..."
    if (status === 404) return "This item no longer exists. Refresh the page."
    if (status === 422) {
        if (Array.isArray(detail) && detail.length > 0) {
            const issue = detail[0] as ValidationIssue
            const field = (issue.loc ?? []).filter((part) => part !== "body").join(".")
            return `Invalid ${field || "field"}: ${issue.msg ?? "check the value"}`
        }
        return "Some fields are invalid. Check them and try again."
    }
    // The API returns a readable JSON detail for 409/500/503 and friends.
    if (typeof detail === "string" && detail.trim()) return detail
    if (status >= 500) return "Server error. Please try again in a moment."
    return fallback
}

const URL_PATTERN = /^https?:\/\/\S+\.\S+/i

// Empty is allowed here; callers decide whether the field is required.
export function isValidUrl(value: string): boolean {
    const trimmed = value.trim()
    if (!trimmed) return true
    if (!URL_PATTERN.test(trimmed)) return false
    try {
        new URL(trimmed)
        return true
    } catch {
        return false
    }
}

export function isValidEmail(value: string): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
}
