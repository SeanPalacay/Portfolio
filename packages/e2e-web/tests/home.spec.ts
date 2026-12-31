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

	test("lists the 28 products of the suite and links to them", async ({ page }) => {
		const suite = page.locator("#suite")
		await expect(suite.getByRole("listitem")).toHaveCount(28)
		await expect(suite.getByRole("link", { name: "See them on quanbyit.com" })).toHaveAttribute(
			"href",
			"https://quanbyit.com/products"
		)
	})

	test("the opening leads to the work and to an email", async ({ page }) => {
		const opening = page.locator("#caps li").first()
		await expect(opening.getByRole("link", { name: "See the work" })).toHaveAttribute(
			"href",
			"#work"
		)
		await expect(opening.getByRole("link", { name: "Email me" })).toHaveAttribute(
			"href",
			/^mailto:.+@/
		)
	})

	test("the list of results leads to each project", async ({ page }) => {
		const entries = page.locator("#work .index a")
		await expect(entries).toHaveCount(4)
		for (const entry of await entries.all()) {
			const target = page.locator((await entry.getAttribute("href"))!)
			await expect(target.getByRole("heading", { level: 3 })).toHaveCount(1)
		}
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
