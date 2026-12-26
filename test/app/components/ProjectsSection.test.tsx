import { describe, expect, it } from "vitest"
import { render, screen, within } from "@testing-library/react"
import ProjectsSection, { projectLink } from "@/app/components/ProjectsSection"
import type { Project } from "@/lib/types/content"

describe("projectLink", () => {
  it("names a GitHub link 'View code'", () => {
    expect(projectLink("https://github.com/someone/repo")).toEqual({
      href: "https://github.com/someone/repo",
      label: "View code",
    })
    expect(projectLink("https://gist.github.com/someone/abc")?.label).toBe("View code")
  })

  it.each(["shot.png", "shot.JPG", "shot.jpeg", "shot.webp", "shot.gif", "shot.avif"])(
    "names an image link 'View screenshot' (%s)",
    (file) => {
      expect(projectLink(`https://res.cloudinary.com/demo/${file}`)?.label).toBe("View screenshot")
    },
  )

  it("names any other web link 'Visit site'", () => {
    expect(projectLink("https://example.com/app")?.label).toBe("Visit site")
    expect(projectLink("http://example.com")?.label).toBe("Visit site")
  })

  it("does not treat a lookalike host as GitHub", () => {
    expect(projectLink("https://notgithub.com/repo")?.label).toBe("Visit site")
  })

  it.each(["", "not a url", "javascript:alert(1)", "mailto:me@example.com", "ftp://example.com/file"])(
    "drops a link that is not a web address (%j)",
    (url) => {
      expect(projectLink(url)).toBeNull()
    },
  )
})

describe("ProjectsSection", () => {
  const projects: Project[] = [
    { id: 1, title: "Repo project", type: "Personal", desc: "Has code.", link: "https://github.com/a/b", skill: ["React"] },
    { id: 2, title: "Plain project", type: "", desc: "", link: "", skill: [] },
  ]

  it("renders a numbered heading and one card per project", () => {
    render(<ProjectsSection index={3} items={projects} />)
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("03. Projects")
    expect(screen.getByRole("heading", { level: 3, name: "Repo project" })).toBeInTheDocument()
    expect(screen.getByRole("heading", { level: 3, name: "Plain project" })).toBeInTheDocument()
  })

  it("labels the link by where it goes and opens it in a new tab", () => {
    render(<ProjectsSection index={1} items={projects} />)
    const link = screen.getByRole("link", { name: /view code/i })
    expect(link).toHaveAttribute("href", "https://github.com/a/b")
    expect(link).toHaveAttribute("target", "_blank")
    expect(link).toHaveAttribute("rel", expect.stringContaining("noopener"))
  })

  it("shows no link, tags or empty description for a bare project", () => {
    render(<ProjectsSection index={1} items={[projects[1]]} />)
    const card = screen.getByRole("heading", { level: 3, name: "Plain project" }).closest("li")!
    expect(within(card).queryByRole("link")).not.toBeInTheDocument()
    expect(within(card).queryByRole("list")).not.toBeInTheDocument()
  })
})
