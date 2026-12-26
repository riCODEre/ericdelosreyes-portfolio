import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios"
import {
  BACKEND_URL,
  MAX_RETRIES,
  REQUEST_TIMEOUT_MS,
  WRITE_TIMEOUT_MS,
  delay,
  isRetryableStatus,
  retryDelay,
} from "./config"

/**
 * Browser API client (the admin, which needs the session cookie).
 * - Every attempt times out after REQUEST_TIMEOUT_MS; writes get WRITE_TIMEOUT_MS.
 * - Safe requests (GET/HEAD/OPTIONS) retry up to MAX_RETRIES times on a network
 *   error, timeout or 5xx. Writes are never retried, so nothing is saved twice.
 * The public page does not use this: it reads on the server (see ./content.ts).
 */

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

  // No response covers network drops, DNS, timeouts, and a 5xx the browser hid
  // behind a CORS error (error responses from the API can lack CORS headers).
  return isRetryableStatus(error.response?.status)
}

apiClient.interceptors.response.use(undefined, async (error: unknown) => {
  if (!axios.isAxiosError(error) || !shouldRetry(error)) {
    return Promise.reject(error)
  }

  const config = error.config as RetryableConfig
  const attempt = (config.__retryCount ?? 0) + 1
  config.__retryCount = attempt

  await delay(retryDelay(attempt))

  if (config.signal?.aborted) {
    return Promise.reject(error)
  }

  return apiClient.request(config)
})
