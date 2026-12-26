import { expect, fixtures, test } from "./helpers/mock-api"

/**
 * The public landing page (app/(site)/page.tsx, the owner's original design),
 * rendered from the mock API's fixtures (e2e/fixtures/content.json). It loads
 * its content in the browser. If this file is red, do not deploy.
 */

test("renders the content from the API", async ({ page }) => {
  const pageErrors: string[] = []
  page.on("pageerror", (error) => pageErrors.push(error.message))

  await page.goto("/")

  await expect(page.getByText(fixtures.hero.about).first()).toBeVisible()
  for (const project of fixtures.projects) {
    await expect(page.getByText(project.title).first()).toBeAttached()
  }
  for (const job of fixtures.exp) {
    await expect(page.getByText(job.company).first()).toBeAttached()
  }
  for (const cert of fixtures.certifications) {
    await expect(page.getByText(cert.title).first()).toBeAttached()
  }
  expect(pageErrors).toEqual([])
})

test("loads its own stylesheets and none of the admin's", async ({ page }) => {
  await page.goto("/")
  await expect(page.getByText(fixtures.hero.about).first()).toBeVisible()
  const sheets = await page.evaluate(() => [...document.styleSheets].map((sheet) => sheet.href ?? ""))
  expect(sheets.some((href) => href.includes("daisyui"))).toBe(true)
  expect(sheets.some((href) => href.includes("font-awesome"))).toBe(true)
  expect(sheets.some((href) => href.includes("fixer"))).toBe(false)
})
