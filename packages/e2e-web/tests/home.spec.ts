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

	test("serves the home page's social preview image", async ({ page, request }) => {
		const openGraphImage = page.locator('meta[property="og:image"]')
		await expect(openGraphImage).toHaveAttribute(
			"content",
			/^https?:\/\/.+\/portfolio\/palux-portrait\.jpg$/
		)
		const imageUrl = (await openGraphImage.getAttribute("content"))!

		await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
			"content",
			"summary_large_image"
		)
		await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute("content", imageUrl)
		await expect(page.locator('meta[property="og:image:width"]')).toHaveAttribute("content", "1200")
		await expect(page.locator('meta[property="og:image:height"]')).toHaveAttribute("content", "630")
		await expect(page.locator('meta[property="og:image:alt"]')).toHaveAttribute(
			"content",
			/Sean Jethro Palacay/
		)

		const imageResponse = await request.get(new URL(imageUrl).pathname)
		expect(imageResponse.ok()).toBe(true)
		expect(imageResponse.headers()["content-type"]).toBe("image/jpeg")
	})

	test("lists four projects", async ({ page }) => {
		await expect(page.locator("#work").getByRole("heading", { level: 3 })).toHaveCount(4)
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
