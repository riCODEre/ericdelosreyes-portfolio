import { expect, fixtures, test } from "./helpers/mock-api"

/**
 * The public home page, rendered from the mock API's fixtures
 * (e2e/fixtures/content.json). If this file is red, do not deploy.
 */

const SECTION_IDS = ["about", "experience", "projects", "skills", "certifications", "recommendations", "contact"]
const NAV_LINKS = ["About", "Experience", "Projects", "Skills", "Contact"]

test("renders every section from the API", async ({ page }) => {
  const pageErrors: string[] = []
  page.on("pageerror", (error) => pageErrors.push(error.message))

  const response = await page.goto("/")
  expect(response?.status()).toBe(200)

  // Landmarks and exactly one h1: the greeting.
  await expect(page.locator("header").first()).toBeVisible()
  await expect(page.locator("main")).toBeVisible()
  await expect(page.locator("footer")).toBeVisible()
  await expect(page.locator("h1")).toHaveCount(1)
  await expect(page.locator("h1")).toContainText(fixtures.hero.greeting)

  for (const id of SECTION_IDS) {
    await expect(page.locator(`section#${id}`), `section #${id}`).toBeVisible()
  }

  await expect(page.getByText(fixtures.hero.description)).toBeVisible()
  await expect(page.getByText(fixtures.hero.about)).toBeVisible()
  for (const job of fixtures.exp) {
    await expect(page.locator("#experience").getByText(job.company).first()).toBeVisible()
  }
  for (const project of fixtures.projects) {
    await expect(page.locator("#projects").getByRole("heading", { name: project.title })).toBeVisible()
  }
  for (const group of fixtures.skills) {
    await expect(page.locator("#skills").getByRole("heading", { name: group.title, exact: true })).toBeVisible()
    await expect(page.locator("#skills").getByText(group.skillSet[0], { exact: true })).toBeVisible()
  }
  // Skill groups render in sortOrder order.
  const skillOrder = [...fixtures.skills].sort((a, b) => a.sortOrder - b.sortOrder).map((group) => group.title)
  await expect(page.locator("#skills").getByRole("heading", { level: 3 })).toHaveText(skillOrder.map((title) => `// ${title}`))
  await expect(
    page.locator("#certifications").getByRole("heading", { name: fixtures.certifications[0].title }),
  ).toBeVisible()
  await expect(page.locator("#recommendations").getByText(fixtures.recommendations[0].name).first()).toBeVisible()
  await expect(page.locator("#recommendations").getByText(fixtures.recommendations[0].remark)).toBeVisible()
  await expect(page.locator("#contact").getByText(fixtures.hero.email).first()).toBeVisible()

  expect(pageErrors, "uncaught errors on /").toEqual([])
})

test("the header links every navigable section", async ({ page }) => {
  await page.goto("/")
  const isDesktop = (page.viewportSize()?.width ?? 0) >= 1024
  if (!isDesktop) await page.getByRole("button", { name: "Open menu" }).click()

  const nav = page.getByRole("navigation", { name: "Main" })
  await expect(nav.getByRole("link")).toHaveText([...NAV_LINKS, /résumé/i])
})

test("desktop nav anchors scroll to their section", async ({ page }) => {
  await page.goto("/")
  test.skip((page.viewportSize()?.width ?? 0) < 1024, "desktop nav only shows from the lg breakpoint")

  const nav = page.getByRole("navigation", { name: "Main" })
  for (const name of ["Projects", "Experience", "Contact"]) {
    await nav.getByRole("link", { name, exact: true }).click()
    const id = name.toLowerCase()
    await expect(page).toHaveURL(new RegExp(`#${id}$`))
    await expect(page.locator(`#${id}-title`)).toBeInViewport()
  }
})

test("the mobile menu opens, navigates and closes", async ({ page }) => {
  await page.goto("/")
  test.skip((page.viewportSize()?.width ?? 0) >= 1024, "the menu button only shows below the lg breakpoint")

  const menuButton = page.getByRole("button", { name: "Open menu" })
  await expect(menuButton).toHaveAttribute("aria-expanded", "false")
  await expect(page.getByRole("navigation", { name: "Main" })).toHaveCount(0)

  await menuButton.click()
  const closeButton = page.getByRole("button", { name: "Close menu" })
  await expect(closeButton).toHaveAttribute("aria-expanded", "true")
  const nav = page.getByRole("navigation", { name: "Main" })
  await expect(nav).toBeVisible()

  // A link scrolls to its section and closes the menu.
  await nav.getByRole("link", { name: "Experience", exact: true }).click()
  await expect(page).toHaveURL(/#experience$/)
  await expect(page.locator("#experience-title")).toBeInViewport()
  await expect(page.getByRole("button", { name: "Open menu" })).toHaveAttribute("aria-expanded", "false")
  await expect(page.getByRole("navigation", { name: "Main" })).toHaveCount(0)

  // Escape closes it too, and hands focus back to the menu button.
  await page.getByRole("button", { name: "Open menu" }).click()
  await expect(page.getByRole("navigation", { name: "Main" })).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(page.getByRole("navigation", { name: "Main" })).toHaveCount(0)
  await expect(page.getByRole("button", { name: "Open menu" })).toBeFocused()
})
