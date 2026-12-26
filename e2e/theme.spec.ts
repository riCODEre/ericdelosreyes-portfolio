import { expect, test } from "./helpers/mock-api"

/**
 * The theme lives on <html class="dark">; the visitor's pick is saved in
 * localStorage("theme") and applied before first paint on the next visit.
 * The browser reports a dark system theme (playwright.config.ts colorScheme),
 * so a light page after reload can only come from the saved choice.
 */

test("the theme toggle switches the theme and the choice survives a reload", async ({ page }) => {
  await page.goto("/")
  const html = page.locator("html")
  await expect(html).toHaveClass(/\bdark\b/)

  await page.getByRole("button", { name: "Switch to light theme" }).click()
  await expect(html).not.toHaveClass(/\bdark\b/)
  expect(await page.evaluate(() => window.localStorage.getItem("theme"))).toBe("light")

  await page.reload()
  await expect(html).not.toHaveClass(/\bdark\b/)
  await expect(page.getByRole("button", { name: "Switch to dark theme" })).toBeVisible()

  await page.getByRole("button", { name: "Switch to dark theme" }).click()
  await expect(html).toHaveClass(/\bdark\b/)
  expect(await page.evaluate(() => window.localStorage.getItem("theme"))).toBe("dark")
})

test.describe("with a light system theme", () => {
  test.use({ colorScheme: "light" })

  test("and no saved choice, the site follows the system theme", async ({ page }) => {
    await page.goto("/")
    await expect(page.locator("html")).not.toHaveClass(/\bdark\b/)
    await expect(page.getByRole("button", { name: "Switch to dark theme" })).toBeVisible()
  })
})
