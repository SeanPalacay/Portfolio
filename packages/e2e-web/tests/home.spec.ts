import { expect, test } from "@playwright/test"

test.describe("home page", () => {
	test.beforeEach(async ({ page }) => {
		await page.goto("/")
	})

	test("introduces Sean", async ({ page }) => {
		await expect(page).toHaveTitle("PALUX, Sean Jethro Palacay")
		await expect(page.getByRole("heading", { level: 1 })).toContainText("PALUX")
		await expect(page.getByText(/Technical lead and full-stack engineer/)).toBeVisible()
	})

	test("lists four projects", async ({ page }) => {
		await expect(page.locator("#work").getByRole("heading", { level: 3 })).toHaveCount(4)
	})

	test("offers ways to get in touch", async ({ page }) => {
		const contact = page.locator("#contact")
		await expect(contact.getByRole("link", { name: /@gmail\.com$/ })).toHaveAttribute(
			"href",
			/^mailto:/
		)
		await expect(contact.getByRole("link", { name: "LinkedIn" })).toBeVisible()
		await expect(contact.getByRole("link", { name: "GitHub" })).toBeVisible()
	})

	test("shows visitors no links into the app", async ({ page }) => {
		for (const name of ["Dashboard", "Session", "Login"]) {
			await expect(page.getByRole("link", { name, exact: true })).toHaveCount(0)
		}
		await expect(page.getByRole("button", { name: "Logout" })).toHaveCount(0)
	})
})
