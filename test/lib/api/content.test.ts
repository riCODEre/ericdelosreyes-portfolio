// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import {
  bySortOrder,
  getHero,
  getPortfolioContent,
  getProjects,
  getSkills,
  parseHero,
  parseList,
} from "@/lib/api/content"
import type { Project, WorkExp } from "@/lib/types/content"

// Public content is read on the server with fetch. Same retry rules as the
// browser client: GET retried on a network error or 5xx, at most twice.

type FetchReply = { status: number; body?: unknown } | Error

function stubFetch(reply: (url: string, callIndex: number) => FetchReply) {
  const urls: string[] = []
  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input)
    const result = reply(url, urls.length)
    urls.push(url)
    if (result instanceof Error) throw result
    return new Response(result.body === undefined ? null : JSON.stringify(result.body), {
      status: result.status,
      headers: { "Content-Type": "application/json" },
    })
  })
  vi.stubGlobal("fetch", fetchMock)
  return urls
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.spyOn(console, "warn").mockImplementation(() => {})
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

describe("parseHero", () => {
  it("keeps text fields and turns missing or non-text ones into empty strings", () => {
    const hero = parseHero({ id: 3, greeting: "hi", subtitle: null, email: 42, about: "About me" })
    expect(hero).toEqual({
      id: 3,
      greeting: "hi",
      subtitle: "",
      description: "",
      expStart: "",
      email: "",
      profile: "",
      imageBG: "",
      about: "About me",
    })
  })

  it("defaults a missing id to 0", () => {
    expect(parseHero({}).id).toBe(0)
  })

  it.each([null, [], "hero", 1])("rejects a response that is not an object (%j)", (data) => {
    expect(() => parseHero(data)).toThrow()
  })
})

describe("parseList", () => {
  it("drops rows that are not objects", () => {
    expect(parseList<Project>([{ id: 1 }, null, "x", 3, [1], { id: 2 }])).toEqual([{ id: 1 }, { id: 2 }])
  })

  it("makes the listed fields string arrays, so the page can always .map() them", () => {
    const rows = parseList<WorkExp>(
      [
        { id: 1, desc: ["a", 2, null, "b"], skill: "React" },
        { id: 2, desc: undefined },
      ],
      ["desc", "skill"],
    )
    expect(rows).toEqual([
      { id: 1, desc: ["a", "b"], skill: [] },
      { id: 2, desc: [], skill: [] },
    ])
  })

  it("rejects a response that is not a list", () => {
    expect(() => parseList({ items: [] })).toThrow()
  })
})

describe("bySortOrder", () => {
  it("orders rows by sortOrder, lowest first", () => {
    const rows = [
      { title: "C", sortOrder: 2 },
      { title: "A", sortOrder: 0 },
      { title: "B", sortOrder: 1 },
    ]
    expect(bySortOrder(rows).map((row) => row.title)).toEqual(["A", "B", "C"])
  })

  it("keeps the API order when sortOrder is missing (older API) or tied", () => {
    const missing = [{ title: "Z" }, { title: "A" }, { title: "M" }]
    expect(bySortOrder(missing).map((row) => row.title)).toEqual(["Z", "A", "M"])
    const tied = [
      { title: "Z", sortOrder: 0 },
      { title: "A", sortOrder: 0 },
    ]
    expect(bySortOrder(tied).map((row) => row.title)).toEqual(["Z", "A"])
  })

  it("does not change the input array", () => {
    const rows = [{ sortOrder: 1 }, { sortOrder: 0 }]
    bySortOrder(rows)
    expect(rows).toEqual([{ sortOrder: 1 }, { sortOrder: 0 }])
  })
})

describe("section loaders", () => {
  it("returns skill groups in sortOrder order", async () => {
    stubFetch(() => ({
      status: 200,
      body: [
        { id: 2, title: "Backend", skillSet: ["FastAPI"], sortOrder: 1 },
        { id: 1, title: "Frontend", skillSet: ["React"], sortOrder: 0 },
      ],
    }))
    const skills = await getSkills()
    expect(skills?.map((group) => group.title)).toEqual(["Frontend", "Backend"])
  })

  it("keeps the API order for skill groups without sortOrder", async () => {
    stubFetch(() => ({
      status: 200,
      body: [
        { id: 2, title: "Backend", skillSet: ["FastAPI"] },
        { id: 1, title: "Frontend", skillSet: ["React"] },
      ],
    }))
    const skills = await getSkills()
    expect(skills?.map((group) => group.title)).toEqual(["Backend", "Frontend"])
  })

  it("loads a section from the backend URL", async () => {
    const urls = stubFetch(() => ({ status: 200, body: [{ id: 1, title: "Site", skill: ["Next.js"] }] }))
    await expect(getProjects()).resolves.toEqual([{ id: 1, title: "Site", skill: ["Next.js"] }])
    expect(urls).toEqual(["http://api.unit.test/api/v1/projects/"])
  })

  it("retries a 5xx and uses the later success", async () => {
    const urls = stubFetch((_url, i) => (i === 0 ? { status: 503 } : { status: 200, body: { greeting: "hi" } }))
    const result = getHero()
    await vi.runAllTimersAsync()
    await expect(result).resolves.toMatchObject({ greeting: "hi" })
    expect(urls).toHaveLength(2)
  })

  it("retries a network error twice, then hides the section (null)", async () => {
    const urls = stubFetch(() => new TypeError("fetch failed"))
    const result = getProjects()
    await vi.runAllTimersAsync()
    await expect(result).resolves.toBeNull()
    expect(urls).toHaveLength(3)
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining("section hidden"))
  })

  it.each([404, 400, 501])("does not retry %i and hides the section", async (status) => {
    const urls = stubFetch(() => ({ status }))
    const result = getProjects()
    await vi.runAllTimersAsync()
    await expect(result).resolves.toBeNull()
    expect(urls).toHaveLength(1)
  })

  it("hides the section when the response has the wrong shape", async () => {
    stubFetch(() => ({ status: 200, body: { not: "a list" } }))
    const result = getProjects()
    await vi.runAllTimersAsync()
    await expect(result).resolves.toBeNull()
  })
})

describe("getPortfolioContent", () => {
  it("loads every section independently: one failure hides only that section", async () => {
    stubFetch((url) => {
      if (url.endsWith("/projects/")) return { status: 404 }
      if (url.endsWith("/hero/")) return { status: 200, body: { greeting: "hi" } }
      return { status: 200, body: [] }
    })
    const result = getPortfolioContent()
    await vi.runAllTimersAsync()
    const content = await result
    expect(content.projects).toBeNull()
    expect(content.hero).toMatchObject({ greeting: "hi" })
    expect(content.experience).toEqual([])
    expect(content.skills).toEqual([])
    expect(content.certifications).toEqual([])
    expect(content.recommendations).toEqual([])
  })

  it("does not throw when everything fails outside a live regeneration (dev, test, build)", async () => {
    stubFetch(() => ({ status: 404 }))
    const result = getPortfolioContent()
    await vi.runAllTimersAsync()
    await expect(result).resolves.toEqual({
      hero: null,
      experience: null,
      skills: null,
      projects: null,
      certifications: null,
      recommendations: null,
    })
  })

  it("throws when everything fails during a live regeneration, so the last good page stays up", async () => {
    vi.stubEnv("NODE_ENV", "production")
    vi.stubEnv("NEXT_PHASE", "phase-production-server")
    stubFetch(() => ({ status: 404 }))
    const result = getPortfolioContent()
    const outcome = expect(result).rejects.toThrow(/unreachable/i)
    await vi.runAllTimersAsync()
    await outcome
  })

  it("never throws during next build, so an API outage cannot block a deploy", async () => {
    vi.stubEnv("NODE_ENV", "production")
    vi.stubEnv("NEXT_PHASE", "phase-production-build")
    stubFetch(() => ({ status: 404 }))
    const result = getPortfolioContent()
    await vi.runAllTimersAsync()
    await expect(result).resolves.toMatchObject({ hero: null })
  })
})
