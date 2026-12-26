import { afterEach, describe, expect, it, vi } from "vitest"
import { act, renderHook, waitFor } from "@testing-library/react"
import type { ListResource } from "@/lib/api/admin"
import { useListEditor, type ListRow } from "@/app/fixer/lib/useListEditor"
import { httpError, networkError } from "../../helpers/axios-stub"

// The shared state behind the five list editors (experience, skills, projects,
// certifications, recommendations), driven through a scripted resource.

type Item = { id?: number; title: string }

function fakeResource(initial: Item[] = []) {
  let nextId = 100
  const resource = {
    list: vi.fn<ListResource<Item>["list"]>(async () => initial),
    create: vi.fn<ListResource<Item>["create"]>(async (payload) => ({ ...(payload as Item), id: nextId++ })),
    update: vi.fn<ListResource<Item>["update"]>(async (id, payload) => ({ ...(payload as Item), id })),
    remove: vi.fn<ListResource<Item>["remove"]>(async () => undefined),
  }
  return resource
}

const toPayload = (row: ListRow<Item>, index: number) => ({ title: row.title, sortOrder: index })

async function renderEditor(resource: ReturnType<typeof fakeResource>) {
  const view = renderHook(() => useListEditor<Item>({ resource, noun: "projects", toPayload }))
  await waitFor(() => expect(view.result.current.loading).toBe(false))
  return view
}

afterEach(() => {
  vi.useRealTimers()
})

describe("loading", () => {
  it("loads the rows and gives each a stable key", async () => {
    const resource = fakeResource([{ id: 1, title: "A" }, { id: 2, title: "B" }])
    const { result } = await renderEditor(resource)
    expect(result.current.rows).toEqual([
      { id: 1, title: "A", _key: "id-1" },
      { id: 2, title: "B", _key: "id-2" },
    ])
    expect(result.current.loadError).toBe("")
    expect(result.current.isDirty).toBe(false)
  })

  it("explains a failed load and can reload", async () => {
    const resource = fakeResource()
    resource.list.mockRejectedValueOnce(networkError())
    const { result } = await renderEditor(resource)
    expect(result.current.loadError).toBe("Could not reach the server. Check your connection and try again.")

    resource.list.mockResolvedValueOnce([{ id: 7, title: "Back" }])
    act(() => result.current.reload())
    await waitFor(() => expect(result.current.rows).toHaveLength(1))
    expect(result.current.loadError).toBe("")
  })
})

describe("editing", () => {
  it("marks the list unsaved on update, move and add", async () => {
    const { result } = await renderEditor(fakeResource([{ id: 1, title: "A" }, { id: 2, title: "B" }]))

    act(() => result.current.update("id-1", { title: "A2" }))
    expect(result.current.rows[0].title).toBe("A2")
    expect(result.current.isDirty).toBe(true)

    act(() => result.current.move(0, "down"))
    expect(result.current.rows.map((row) => row.id)).toEqual([2, 1])

    let key = ""
    act(() => {
      key = result.current.addDraft({ title: "New" })
    })
    expect(result.current.rows[2]).toMatchObject({ id: undefined, title: "New", _key: key })
    expect(key).toMatch(/^draft-/)
  })

  it("ignores a move past either end", async () => {
    const { result } = await renderEditor(fakeResource([{ id: 1, title: "A" }, { id: 2, title: "B" }]))
    act(() => result.current.move(0, "up"))
    act(() => result.current.move(1, "down"))
    expect(result.current.rows.map((row) => row.id)).toEqual([1, 2])
  })
})

describe("saving", () => {
  it("updates saved rows, creates drafts, sends the order, and clears the unsaved flag", async () => {
    const resource = fakeResource([{ id: 1, title: "A" }])
    const { result } = await renderEditor(resource)
    act(() => {
      result.current.addDraft({ title: "Draft" })
    })

    let ok = false
    await act(async () => {
      ok = await result.current.save()
    })
    expect(ok).toBe(true)
    expect(resource.update).toHaveBeenCalledWith(1, { title: "A", sortOrder: 0 })
    expect(resource.create).toHaveBeenCalledWith({ title: "Draft", sortOrder: 1 })
    expect(result.current.rows[1].id).toBe(100)
    expect(result.current.isDirty).toBe(false)
    expect(result.current.saveStatus).toBe("success")
  })

  it("writes created ids back, so a retry after a partial failure never duplicates", async () => {
    const resource = fakeResource([{ id: 1, title: "A" }])
    resource.update.mockRejectedValueOnce(httpError(500))
    const { result } = await renderEditor(resource)
    act(() => {
      result.current.addDraft({ title: "Draft" })
    })

    let ok = true
    await act(async () => {
      ok = await result.current.save()
    })
    expect(ok).toBe(false)
    expect(result.current.saveStatus).toBe("error")
    expect(result.current.errorMessage).toBe(
      "1 of 2 projects not saved (#1): Server error. Please try again in a moment.",
    )
    expect(result.current.rows[1].id).toBe(100)
    expect(result.current.isDirty).toBe(true)

    // Retry: the draft is now a saved row, so it is updated, not created again.
    await act(async () => {
      ok = await result.current.save()
    })
    expect(ok).toBe(true)
    expect(resource.create).toHaveBeenCalledTimes(1)
    expect(resource.update).toHaveBeenLastCalledWith(100, { title: "Draft", sortOrder: 1 })
  })

  it("shows the reason alone when every row fails", async () => {
    const resource = fakeResource([{ id: 1, title: "A" }])
    resource.update.mockRejectedValueOnce(
      httpError(422, { detail: [{ loc: ["body", "title"], msg: "Field required" }] }),
    )
    const { result } = await renderEditor(resource)
    await act(async () => {
      await result.current.save()
    })
    expect(result.current.errorMessage).toBe("Invalid title: Field required")
  })

  it("keeps edits typed during a save marked unsaved", async () => {
    const resource = fakeResource([{ id: 1, title: "A" }])
    let finish: () => void = () => {}
    resource.update.mockImplementationOnce(
      (id, payload) => new Promise((resolve) => (finish = () => resolve({ ...(payload as Item), id }))),
    )
    const { result } = await renderEditor(resource)

    let saving: Promise<boolean> = Promise.resolve(false)
    act(() => {
      saving = result.current.save()
    })
    act(() => result.current.update("id-1", { title: "Typed meanwhile" }))
    await act(async () => {
      finish()
      await saving
    })
    expect(result.current.isDirty).toBe(true)
  })

  it("ignores a second save while one is running", async () => {
    const resource = fakeResource([{ id: 1, title: "A" }])
    let finish: () => void = () => {}
    resource.update.mockImplementationOnce(
      (id, payload) => new Promise((resolve) => (finish = () => resolve({ ...(payload as Item), id }))),
    )
    const { result } = await renderEditor(resource)

    let first: Promise<boolean> = Promise.resolve(false)
    let second = true
    await act(async () => {
      first = result.current.save()
      second = await result.current.save()
    })
    expect(second).toBe(false)
    await act(async () => {
      finish()
      await first
    })
    expect(resource.update).toHaveBeenCalledTimes(1)
  })

  it("returns to idle a moment after a successful save", async () => {
    const { result } = await renderEditor(fakeResource([{ id: 1, title: "A" }]))
    vi.useFakeTimers()
    await act(async () => {
      await result.current.save()
    })
    expect(result.current.saveStatus).toBe("success")
    act(() => vi.advanceTimersByTime(2_500))
    expect(result.current.saveStatus).toBe("idle")
  })
})

describe("removing", () => {
  it("drops a draft locally without calling the API", async () => {
    const resource = fakeResource()
    const { result } = await renderEditor(resource)
    let key = ""
    act(() => {
      key = result.current.addDraft({ title: "Draft" })
    })
    await act(async () => {
      expect(await result.current.remove(key)).toBe(true)
    })
    expect(resource.remove).not.toHaveBeenCalled()
    expect(result.current.rows).toEqual([])
  })

  it("deletes a saved row on the server", async () => {
    const resource = fakeResource([{ id: 1, title: "A" }])
    const { result } = await renderEditor(resource)
    await act(async () => {
      expect(await result.current.remove("id-1")).toBe(true)
    })
    expect(resource.remove).toHaveBeenCalledWith(1)
    expect(result.current.rows).toEqual([])
  })

  it("treats a 404 as already deleted", async () => {
    const resource = fakeResource([{ id: 1, title: "A" }])
    resource.remove.mockRejectedValueOnce(httpError(404))
    const { result } = await renderEditor(resource)
    await act(async () => {
      expect(await result.current.remove("id-1")).toBe(true)
    })
    expect(result.current.rows).toEqual([])
  })

  it("keeps the row and explains any other failure", async () => {
    const resource = fakeResource([{ id: 1, title: "A" }])
    resource.remove.mockRejectedValueOnce(httpError(503))
    const { result } = await renderEditor(resource)
    await act(async () => {
      expect(await result.current.remove("id-1")).toBe(false)
    })
    expect(result.current.rows).toHaveLength(1)
    expect(result.current.saveStatus).toBe("error")
    expect(result.current.errorMessage).toBe("Server error. Please try again in a moment.")
  })

  it("treats an unknown key as nothing to do", async () => {
    const resource = fakeResource()
    const { result } = await renderEditor(resource)
    await act(async () => {
      expect(await result.current.remove("nope")).toBe(true)
    })
    expect(resource.remove).not.toHaveBeenCalled()
  })
})
