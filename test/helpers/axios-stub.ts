import {
  AxiosError,
  type AxiosAdapter,
  type AxiosInstance,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from "axios"

/**
 * Replaces an axios instance's transport with a scripted one, so tests drive
 * the real interceptors (timeouts, retries, 401 handling) without a network.
 *
 * A reply is either an HTTP status (+ JSON body) or a network failure (no
 * response, like a dropped connection or a timeout).
 */
export type StubReply =
  | { status: number; data?: unknown }
  | { network: true; code?: string; message?: string }

export type StubHandler = (config: InternalAxiosRequestConfig, callIndex: number) => StubReply | Promise<StubReply>

export type StubCall = {
  method: string
  url: string
  timeout: number | undefined
  data: unknown
}

export function stubAdapter(instance: AxiosInstance, handler: StubHandler) {
  const calls: StubCall[] = []
  const original = instance.defaults.adapter

  const adapter: AxiosAdapter = async (config) => {
    const index = calls.length
    calls.push({
      method: (config.method ?? "get").toLowerCase(),
      url: config.url ?? "",
      timeout: config.timeout,
      data: typeof config.data === "string" && config.data ? JSON.parse(config.data) : config.data,
    })
    const reply = await handler(config, index)

    if ("network" in reply) {
      throw new AxiosError(reply.message ?? "Network Error", reply.code ?? AxiosError.ERR_NETWORK, config, {})
    }

    const response: AxiosResponse = {
      data: reply.data ?? null,
      status: reply.status,
      statusText: String(reply.status),
      headers: {},
      config,
    }
    if (reply.status >= 200 && reply.status < 300) return response
    throw new AxiosError(
      `Request failed with status code ${reply.status}`,
      reply.status >= 500 ? AxiosError.ERR_BAD_RESPONSE : AxiosError.ERR_BAD_REQUEST,
      config,
      {},
      response,
    )
  }

  instance.defaults.adapter = adapter
  return {
    calls,
    restore: () => {
      instance.defaults.adapter = original
    },
  }
}

/** Builds an AxiosError with a response, for code that only inspects errors. */
export function httpError(status: number, data?: unknown): AxiosError {
  const config = { headers: {} } as InternalAxiosRequestConfig
  return new AxiosError(`Request failed with status code ${status}`, AxiosError.ERR_BAD_RESPONSE, config, {}, {
    data,
    status,
    statusText: String(status),
    headers: {},
    config,
  })
}

/** Builds an AxiosError with no response (network drop, DNS, timeout). */
export function networkError(code: string = AxiosError.ERR_NETWORK): AxiosError {
  return new AxiosError("Network Error", code, { headers: {} } as InternalAxiosRequestConfig, {})
}
