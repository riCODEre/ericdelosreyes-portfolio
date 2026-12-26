import { describe, expect, it, vi } from "vitest"
import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import type { Skill } from "@/lib/types/content"

// Skill groups reorder like every other list: move up/down, then Save sends
// each group's position as sortOrder.

const skillsApi = vi.hoisted(() => ({
  list: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
}))

vi.mock("@/lib/api/admin", () => ({ skillsApi }))

import SkillsEditor from "@/app/fixer/components/editors/SkillsEditor"

const GROUPS: Skill[] = [
  { id: 1, title: "Frontend", skillSet: ["React"], sortOrder: 0 },
  { id: 2, title: "Backend", skillSet: ["FastAPI"], sortOrder: 1 },
]

describe("SkillsEditor", () => {
  it("moves a group and saves the new order as sortOrder", async () => {
    skillsApi.list.mockResolvedValue(GROUPS)
    skillsApi.update.mockImplementation(async (id: number, payload: object) => ({ ...payload, id }))
    const user = userEvent.setup()
    render(<SkillsEditor onDirtyChange={() => {}} />)

    const backend = await screen.findByRole("region", { name: "skill group 2: Backend" })
    await user.click(within(backend).getByRole("button", { name: "Move Backend up" }))
    expect(screen.getByRole("region", { name: "skill group 1: Backend" })).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: /save/i }))
    await waitFor(() => expect(skillsApi.update).toHaveBeenCalledTimes(2))
    expect(skillsApi.update).toHaveBeenCalledWith(2, { title: "Backend", skillSet: ["FastAPI"], sortOrder: 0 })
    expect(skillsApi.update).toHaveBeenCalledWith(1, { title: "Frontend", skillSet: ["React"], sortOrder: 1 })
  })

  it("offers move buttons on every group", async () => {
    skillsApi.list.mockResolvedValue(GROUPS)
    render(<SkillsEditor onDirtyChange={() => {}} />)
    const frontend = await screen.findByRole("region", { name: "skill group 1: Frontend" })
    expect(within(frontend).getByRole("button", { name: "Move Frontend up" })).toBeDisabled()
    expect(within(frontend).getByRole("button", { name: "Move Frontend down" })).toBeEnabled()
  })
})
