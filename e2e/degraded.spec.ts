import { expect, failContent, fixtures, mockApiLog, resetMockApi, test } from "./helpers/mock-api"

/**
 * A section whose endpoint fails is left out; the rest of the page still
 * renders. These switch the shared mock API into a failure mode, so the
 * "degraded" project runs them alone, after every other spec
 * (playwright.config.ts).
 */

test.describe.configure({ mode: "serial" })

test.beforeEach(async ({ request }) => {
  await resetMockApi(request)
})

test.afterAll(async ({ request }) => {
  await resetMockApi(request)
})

test("a failing section hides itself and drops out of the nav", async ({ page, request }) => {
  await failContent(request, { "/projects/": 500 })

  const response = await page.goto("/")
  expect(response?.status()).toBe(200)

  await expect(page.locator("section#experience")).toBeVisible()
  await expect(page.locator("section#skills")).toBeVisible()
  await expect(page.locator("section#projects")).toHaveCount(0)
  await expect(page.getByText(fixtures.projects[0].title)).toHaveCount(0)

  const nav = page.getByRole("navigation", { name: "Main" })
  await expect(nav.getByRole("link", { name: "Experience", exact: true })).toBeVisible()
  await expect(nav.getByRole("link", { name: "Projects", exact: true })).toHaveCount(0)

  // Section numbers close the gap: Skills moves up to 03.
  await expect(page.locator("#skills-title")).toContainText("03.")

  // A 5xx is retried twice before the section gives up.
  const projectCalls = (await mockApiLog(request)).filter((call) => call.path === "/projects/")
  expect(projectCalls.length).toBeGreaterThanOrEqual(3)
  expect(projectCalls.length % 3).toBe(0)
})

test("a 404 is not retried and also hides its section", async ({ page, request }) => {
  await failContent(request, { "/certifications/": 404 })
  await page.goto("/")

  await expect(page.locator("section#recommendations")).toBeVisible()
  await expect(page.locator("section#certifications")).toHaveCount(0)

  const calls = (await mockApiLog(request)).filter((call) => call.path === "/certifications/")
  const contentLoads = (await mockApiLog(request)).filter((call) => call.path === "/hero/")
  // One certifications call per page render, never a retry.
  expect(calls.length).toBe(contentLoads.length)
})

test("with the whole API down the page still renders its fixed parts", async ({ page, request }) => {
  await failContent(request, {
    "/hero/": 503,
    "/exp/": 503,
    "/skills/": 503,
    "/projects/": 503,
    "/certifications/": 503,
    "/recommendations/": 503,
  })
  const response = await page.goto("/")
  expect(response?.status()).toBe(200)

  await expect(page.locator("h1")).toHaveCount(1)
  await expect(page.locator("section#contact")).toBeVisible()
  for (const id of ["about", "experience", "projects", "skills", "certifications", "recommendations"]) {
    await expect(page.locator(`section#${id}`), `section #${id}`).toHaveCount(0)
  }
  await expect(page.getByText(fixtures.hero.about)).toHaveCount(0)
})
