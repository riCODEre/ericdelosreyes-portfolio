import { describe, expect, it } from "vitest"
import { render, screen } from "@testing-library/react"
import { Chip, ExternalAnchor, SectionHeading } from "@/app/components/ui"

describe("SectionHeading", () => {
  it("renders a level-2 heading numbered with two digits", () => {
    render(<SectionHeading id="about-title" index={1} title="About" />)
    const heading = screen.getByRole("heading", { level: 2 })
    expect(heading).toHaveAttribute("id", "about-title")
    expect(heading).toHaveTextContent("01. About")
  })

  it("keeps two-digit numbers as they are", () => {
    render(<SectionHeading id="x" index={12} title="Twelve" />)
    expect(screen.getByRole("heading")).toHaveTextContent("12. Twelve")
  })
})

describe("ExternalAnchor", () => {
  it("opens in a new tab without an opener and says so to screen readers", () => {
    render(<ExternalAnchor href="https://example.com">Example</ExternalAnchor>)
    const link = screen.getByRole("link", { name: /^Example\s*\(opens in a new tab\)$/ })
    expect(link).toHaveAttribute("href", "https://example.com")
    expect(link).toHaveAttribute("target", "_blank")
    expect(link).toHaveAttribute("rel", "noopener noreferrer")
  })
})

describe("Chip", () => {
  it("renders a list item", () => {
    render(
      <ul>
        <Chip>React</Chip>
        <Chip tone="accent-2">Python</Chip>
      </ul>,
    )
    expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual(["React", "Python"])
  })
})
