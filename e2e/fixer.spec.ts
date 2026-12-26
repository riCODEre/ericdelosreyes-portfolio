import { randomUUID } from "node:crypto"
import { expect, routeAdminApi, SIGNED_IN, test } from "./helpers/mock-api"

// Fresh random values each run: nothing in the repo looks like a real credential.
const GOOD_LOGIN = randomUUID()
const BAD_LOGIN = randomUUID()

/**
 * Form errors are read from the form's own alert: Next's route announcer is
 * also role="alert", so an unscoped query matches two elements.
 *
 * The /fixer admin: login form, the session check and the expired-session
 * redirect. Browser-side API calls are scripted with page.route(); anything
 * not scripted reaches the mock API (content fixtures, /auth/me = 401).
 */

test.describe("login form", () => {
  test("blocks an empty or malformed submit without calling the API", async ({ page }) => {
    const calls = await routeAdminApi(page, {})
    await page.goto("/fixer")

    const submit = page.getByRole("button", { name: /log in/i })
    await submit.click()
    await expect(page.getByText("Enter your email.")).toBeVisible()
    await expect(page.getByText("Enter your password.")).toBeVisible()
    // The first invalid field gets focus.
    await expect(page.getByLabel("Email")).toBeFocused()

    await page.getByLabel("Email").fill("not-an-email")
    await page.getByLabel("Password").fill("secret")
    await submit.click()
    await expect(page.getByText("Enter a valid email.")).toBeVisible()
    await expect(page.getByText("Enter your password.")).toHaveCount(0)

    expect(calls.filter((call) => call.startsWith("POST /auth/login"))).toEqual([])
  })

  test("says so when the email or password is wrong", async ({ page }) => {
    await routeAdminApi(page, {
      "POST /auth/login": { status: 400, body: { detail: "Invalid credentials" } },
    })
    await page.goto("/fixer")
    await page.getByLabel("Email").fill("owner@example.com")
    await page.getByLabel("Password").fill(BAD_LOGIN)
    await page.getByRole("button", { name: /log in/i }).click()

    await expect(page.locator("form").getByRole("alert")).toContainText("Wrong email or password.")
    await expect(page).toHaveURL(/\/fixer$/)
  })

  test("a successful login opens the dashboard", async ({ page }) => {
    let loginBody: unknown = null
    const calls = await routeAdminApi(page, {
      ...SIGNED_IN,
      "POST /auth/login": (route) => {
        loginBody = route.request().postDataJSON()
        return { status: 200, body: { message: "Login successful" } }
      },
    })
    await page.goto("/fixer")
    await page.getByLabel("Email").fill("  owner@example.com ")
    await page.getByLabel("Password").fill(GOOD_LOGIN)
    await page.getByRole("button", { name: /log in/i }).click()

    await expect(page).toHaveURL(/\/fixer\/dashboard(\?.*)?$/)
    await expect(page.getByRole("navigation", { name: "Sections" })).toBeVisible()
    // The email is trimmed before it is sent.
    expect(loginBody).toEqual({ email: "owner@example.com", password: GOOD_LOGIN })
    expect(calls).toContain("GET /auth/me")
  })
})

test.describe("session", () => {
  test("the dashboard sends a signed-out visitor to the login page", async ({ page }) => {
    await routeAdminApi(page, { "GET /auth/me": { status: 401, body: { detail: "Not authenticated" } } })
    await page.goto("/fixer/dashboard")
    await expect(page).toHaveURL(/\/fixer$/)
    await expect(page.getByRole("button", { name: /log in/i })).toBeVisible()
    await expect(page.locator("form").getByRole("alert")).toHaveCount(0)
  })

  test("a 401 while working redirects to /fixer?expired=1 and says why", async ({ page }) => {
    // Signed in, but the session runs out on the first content call.
    await routeAdminApi(page, {
      ...SIGNED_IN,
      "GET /hero/": { status: 401, body: { detail: "Token expired" } },
    })
    await page.goto("/fixer/dashboard")

    await expect(page).toHaveURL(/\/fixer\?expired=1$/)
    await expect(page.locator("form").getByRole("alert")).toContainText(/session expired/i)
  })

  test("a server that cannot be reached does not log the owner out", async ({ page }) => {
    await routeAdminApi(page, { "GET /auth/me": { status: 503, body: { detail: "Service unavailable" } } })
    await page.goto("/fixer/dashboard")
    await expect(page.getByText(/could not reach the server/i)).toBeVisible({ timeout: 15_000 })
    await expect(page).toHaveURL(/\/fixer\/dashboard(\?.*)?$/)
  })
})
