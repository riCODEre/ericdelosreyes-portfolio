import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { AxiosError } from "axios"
import { apiClient } from "@/lib/api/client"
import { MAX_RETRIES, REQUEST_TIMEOUT_MS, WRITE_TIMEOUT_MS } from "@/lib/api/config"
import { stubAdapter, type StubHandler } from "../../helpers/axios-stub"

// The browser API client: timeouts, and which failures are retried.
// Retries wait 400ms then 1200ms (+ up to 200ms jitter), so timers are faked.

let stub: ReturnType<typeof stubAdapter> | null = null

function useStub(handler: StubHandler) {
  stub = stubAdapter(apiClient, handler)
  return stub
}

/** Lets pending promise callbacks run without moving the fake clock. */
const flush = () => vi.advanceTimersByTimeAsync(0)

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  stub?.restore()
  stub = null
  vi.useRealTimers()
})

describe("apiClient defaults", () => {
  it("talks to NEXT_PUBLIC_BACKEND_URL and sends the session cookie", () => {
    expect(apiClient.defaults.baseURL).toBe("http://api.unit.test/api/v1")
    expect(apiClient.defaults.withCredentials).toBe(true)
  })

  it("retries at most twice (three attempts in total)", () => {
    expect(MAX_RETRIES).toBe(2)
  })
})

describe("timeouts", () => {
  it("gives every GET the 10 second timeout", async () => {
    const { calls } = useStub(() => ({ status: 200, data: [] }))
    await apiClient.get("/projects/")
    expect(REQUEST_TIMEOUT_MS).toBe(10_000)
    expect(calls[0].timeout).toBe(REQUEST_TIMEOUT_MS)
  })

  it.each(["post", "put", "patch", "delete"] as const)("gives %s the longer 30 second write timeout", async (method) => {
    const { calls } = useStub(() => ({ status: 200, data: {} }))
    await apiClient.request({ method, url: "/projects/1", data: method === "delete" ? undefined : { title: "x" } })
    expect(WRITE_TIMEOUT_MS).toBe(30_000)
    expect(calls[0].timeout).toBe(WRITE_TIMEOUT_MS)
  })

  it("keeps a timeout the caller set on a write", async () => {
    const { calls } = useStub(() => ({ status: 200, data: {} }))
    await apiClient.post("/projects/", { title: "x" }, { timeout: 5_000 })
    expect(calls[0].timeout).toBe(5_000)
  })
})

describe("retries for GET", () => {
  it("retries a network error and returns the later success", async () => {
    const { calls } = useStub((_config, i) => (i < 2 ? { network: true } : { status: 200, data: ["ok"] }))
    const request = apiClient.get("/skills/")
    await vi.runAllTimersAsync()
    await expect(request).resolves.toMatchObject({ status: 200, data: ["ok"] })
    expect(calls).toHaveLength(3)
  })

  it("retries a timeout (no response)", async () => {
    const { calls } = useStub((_config, i) =>
      i === 0 ? { network: true, code: AxiosError.ECONNABORTED, message: "timeout of 10000ms exceeded" } : { status: 200 },
    )
    const request = apiClient.get("/hero/")
    await vi.runAllTimersAsync()
    await expect(request).resolves.toMatchObject({ status: 200 })
    expect(calls).toHaveLength(2)
  })

  it.each([500, 502, 503, 504])("retries %i and gives up after two retries", async (status) => {
    const { calls } = useStub(() => ({ status }))
    const request = apiClient.get("/exp/")
    const outcome = expect(request).rejects.toMatchObject({ response: { status } })
    await vi.runAllTimersAsync()
    await outcome
    expect(calls).toHaveLength(1 + MAX_RETRIES)
  })

  it.each([400, 401, 403, 404, 422, 501])("does not retry %i", async (status) => {
    const { calls } = useStub(() => ({ status }))
    const request = apiClient.get("/exp/")
    const outcome = expect(request).rejects.toMatchObject({ response: { status } })
    await vi.runAllTimersAsync()
    await outcome
    expect(calls).toHaveLength(1)
  })

  it("waits about 400ms before the first retry and about 1200ms before the second", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0)
    const { calls } = useStub(() => ({ status: 503 }))
    const request = apiClient.get("/projects/")
    const outcome = expect(request).rejects.toBeInstanceOf(AxiosError)

    await flush()
    expect(calls).toHaveLength(1)
    await vi.advanceTimersByTimeAsync(399)
    expect(calls).toHaveLength(1)
    await vi.advanceTimersByTimeAsync(1)
    expect(calls).toHaveLength(2)
    await vi.advanceTimersByTimeAsync(1_199)
    expect(calls).toHaveLength(2)
    await vi.advanceTimersByTimeAsync(1)
    expect(calls).toHaveLength(3)

    await outcome
  })

  it("does not retry a cancelled request", async () => {
    const controller = new AbortController()
    controller.abort()
    const { calls } = useStub(() => ({ status: 200 }))
    const request = apiClient.get("/projects/", { signal: controller.signal })
    const outcome = expect(request).rejects.toMatchObject({ code: AxiosError.ERR_CANCELED })
    await vi.runAllTimersAsync()
    await outcome
    expect(calls).toHaveLength(0)
  })

  it("stops retrying when the caller aborts during the wait", async () => {
    const controller = new AbortController()
    const { calls } = useStub(() => ({ status: 503 }))
    const request = apiClient.get("/projects/", { signal: controller.signal })
    const outcome = expect(request).rejects.toMatchObject({ response: { status: 503 } })
    await flush()
    expect(calls).toHaveLength(1)

    controller.abort()
    await vi.runAllTimersAsync()
    await outcome
    expect(calls).toHaveLength(1)
  })
})

describe("writes are never retried", () => {
  it.each(["post", "put", "patch", "delete"] as const)("%s is sent once on a 500", async (method) => {
    const { calls } = useStub(() => ({ status: 500 }))
    const request = apiClient.request({ method, url: "/projects/1", data: { title: "x" } })
    const outcome = expect(request).rejects.toMatchObject({ response: { status: 500 } })
    await vi.runAllTimersAsync()
    await outcome
    expect(calls).toHaveLength(1)
  })

  it("a POST is sent once on a network error, so nothing is saved twice", async () => {
    const { calls } = useStub(() => ({ network: true }))
    const request = apiClient.post("/projects/", { title: "x" })
    const outcome = expect(request).rejects.toBeInstanceOf(AxiosError)
    await vi.runAllTimersAsync()
    await outcome
    expect(calls).toHaveLength(1)
  })
})
