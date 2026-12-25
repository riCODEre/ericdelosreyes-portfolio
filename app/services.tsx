import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL

if (!BACKEND_URL) {
  const message =
    "NEXT_PUBLIC_BACKEND_URL is not set. Add it to .env.local (e.g. NEXT_PUBLIC_BACKEND_URL=https://api.ericdelosreyes.com/api/v1) and restart the dev server."
  if (process.env.NODE_ENV === "development") {
    throw new Error(message)
  }
  console.error(message)
}

// Per-attempt timeout. Without it a hung connection keeps the page loading forever.
const REQUEST_TIMEOUT_MS = 10_000
// Writes are never retried, so give them longer to survive a backend cold start.
const WRITE_TIMEOUT_MS = 30_000
// Retries for safe (idempotent) requests only: 2 retries = up to 3 attempts.
const MAX_RETRIES = 2
const RETRY_BASE_DELAY_MS = 400
const RETRYABLE_METHODS = new Set(["get", "head", "options"])

type RetryableConfig = InternalAxiosRequestConfig & { __retryCount?: number }

export const apiClient = axios.create({
  baseURL: BACKEND_URL,
  withCredentials: true,
  timeout: REQUEST_TIMEOUT_MS,
})

apiClient.interceptors.request.use((config) => {
  const method = (config.method ?? "get").toLowerCase()
  if (!RETRYABLE_METHODS.has(method) && config.timeout === REQUEST_TIMEOUT_MS) {
    config.timeout = WRITE_TIMEOUT_MS
  }
  return config
})

function shouldRetry(error: AxiosError): boolean {
  if (axios.isCancel(error) || error.code === AxiosError.ERR_CANCELED) return false

  const config = error.config as RetryableConfig | undefined
  if (!config) return false

  const method = (config.method ?? "get").toLowerCase()
  if (!RETRYABLE_METHODS.has(method)) return false
  if ((config.__retryCount ?? 0) >= MAX_RETRIES) return false

  // No response: network drop, DNS, timeout, or a 5xx the browser hid behind a
  // CORS error (error responses from the API can lack CORS headers).
  if (!error.response) return true

  const status = error.response.status
  return status >= 500 && status !== 501
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

apiClient.interceptors.response.use(undefined, async (error: unknown) => {
  if (!axios.isAxiosError(error) || !shouldRetry(error)) {
    return Promise.reject(error)
  }

  const config = error.config as RetryableConfig
  const attempt = (config.__retryCount ?? 0) + 1
  config.__retryCount = attempt

  // 400ms, 1200ms (+ jitter) so retries from several sections don't land together.
  const backoff = RETRY_BASE_DELAY_MS * 3 ** (attempt - 1) + Math.random() * 200
  await delay(backoff)

  if (config.signal?.aborted) {
    return Promise.reject(error)
  }

  return apiClient.request(config)
})
