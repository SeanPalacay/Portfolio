import { expect, test, type Page } from "@playwright/test"

import { softNavigate } from "../soft-navigate"

/** The 3D room loads after the page. */
async function waitForRoom(page: Page) {
	await expect(page.locator("#c")).toHaveClass(/up/, { timeout: 30_000 })
}

/** Scroll to a share of the way through the opening scene. */
const scrollThrough = (page: Page, share: number) =>
	page.locator("#trip").evaluate((trip: HTMLElement, part) => {
		window.scrollTo({
			top: (trip.offsetHeight - window.innerHeight) * part,
			behavior: "instant",
		})
	}, share)

const caption = (page: Page) => page.locator("#caps li.on")

test.describe("home page story", () => {
	test("scrolling moves through the captions, and back again", async ({ page }) => {
		await page.goto("/")
		await waitForRoom(page)
		await expect(caption(page)).toContainText("PALUX")
		await scrollThrough(page, 0.6)
		await expect(caption(page)).toContainText("Systems people rely on")
		await expect(page.locator("#z")).toHaveClass(/up/)
		await scrollThrough(page, 1)
		await expect(caption(page)).toContainText("Apps that keep working")
		await scrollThrough(page, 0)
		await expect(caption(page)).toContainText("PALUX")
	})

	test("resizing inside the screen does not lose the room", async ({ page }) => {
		await page.goto("/")
		await waitForRoom(page)
		await scrollThrough(page, 0.8)
		await expect(page.locator("#c")).toHaveCSS("visibility", "hidden")
		await page.setViewportSize({ width: 1000, height: 700 })
		await scrollThrough(page, 0)
		await expect(caption(page)).toContainText("PALUX")
		await expect(page.locator("#c")).toHaveCSS("visibility", "visible")
		await expect(page.locator("#z")).not.toHaveClass(/up/)
	})

	test("a menu link lands on its section, and Back returns", async ({ page }) => {
		await page.goto("/")
		await waitForRoom(page)
		await page.getByRole("link", { name: "Experience" }).click()
		await expect(page).toHaveURL(/#exp$/)
		await expect(page.locator("#exp")).toBeFocused()
		await expect(page.getByRole("heading", { name: "Experience" })).toBeInViewport()
		await expect(page.locator("#ring")).toBeHidden()
		await page.goBack()
		await expect(page).toHaveURL(/\/$/)
	})

	test("the hologram answers questions", async ({ page }) => {
		await page.goto("/")
		await waitForRoom(page)
		// The button and its panel follow a hologram that never stops moving.
		await page.getByRole("button", { name: "Turn on the hologram" }).click({ force: true })
		await expect(page.locator("#luxsay")).toContainText("I'm Lux", { timeout: 10_000 })
		await page.getByRole("button", { name: "How do I reach him?" }).click({ force: true })
		await expect(page.getByRole("button", { name: "Take me there" })).toBeVisible()
		await page.keyboard.press("Escape")
		await expect(page.locator("#luxpanel")).not.toHaveClass(/open/)
	})

	test("the page policy allows the record's player", async ({ page }) => {
		await page.route("https://open.spotify.com/**", route =>
			route.fulfill({ contentType: "text/html", body: "<p>player</p>" })
		)
		await page.goto("/")
		await waitForRoom(page)
		await page.getByRole("link", { name: "Play The End Of The World" }).click({ force: true })
		await expect(page.frameLocator("#tv iframe").getByText("player")).toBeVisible()
		await page.locator("#tvoff").click()
		await expect(page.locator("#tv")).toBeHidden()
	})

	test("the icon buttons keep their names, and the vinyl one plays the record", async ({
		page,
	}) => {
		await page.route("https://open.spotify.com/**", route =>
			route.fulfill({ contentType: "text/html", body: "<p>player</p>" })
		)
		await page.goto("/")
		await waitForRoom(page)
		const controls = page.locator("#foot")
		await expect(controls).toHaveText("")
		await controls.getByRole("button", { name: "Turn key sounds off" }).click()
		await expect(controls.getByRole("button", { name: "Turn key sounds on" })).toBeVisible()
		await controls.getByRole("button", { name: /^Play The End Of The World/ }).click()
		await expect(page.locator("#tv iframe")).toHaveAttribute("src", /5TD9DWILo3k2FG7GmxyXML/)
		await page.locator("#people").scrollIntoViewIfNeeded()
		const player = (await page.locator("#tv iframe").boundingBox())!
		expect(player.width).toBeGreaterThanOrEqual(280)
		expect(player.height).toBe(80)
		await expect(page.locator("#tv iframe")).toBeInViewport({ ratio: 1 })
		await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }))
		await controls.getByRole("button", { name: "Stop the record" }).click()
		await expect(page.locator("#tv")).toBeHidden()
	})

	test("one click on the record asks Spotify to play", async ({ page }) => {
		await page.route("https://open.spotify.com/**", route =>
			route.fulfill({
				contentType: "text/html",
				body: `<p>waiting</p><script>
					addEventListener("message", e => {
						if (e.data.command !== "play") return
						document.querySelector("p").textContent = "playing"
						parent.postMessage({ type: "playback_update", payload: { isPaused: false, position: 1, duration: 9 } }, "*")
					})
					parent.postMessage({ type: "ready" }, "*")
				</script>`,
			})
		)
		await page.goto("/")
		await waitForRoom(page)
		await page.locator("#deck").click({ force: true })
		await expect(page.frameLocator("#tv iframe").getByText("playing")).toBeVisible()
		await expect(page.locator("#song")).toHaveAttribute("aria-busy", "false")
	})

	test("the music is on from the start and gives way to the record", async ({ page }) => {
		await page.route("https://open.spotify.com/**", route =>
			route.fulfill({ contentType: "text/html", body: "<p>player</p>" })
		)
		await page.goto("/")
		await waitForRoom(page)
		const music = page.locator("#snd")
		const record = page.locator("#song")
		await expect(music).toHaveClass(/\bon\b/)
		await expect(record).not.toHaveClass(/\bon\b/)
		await page.locator("#caps").click()
		await expect(music).toHaveAttribute("title", "Turn music off")

		await record.click()
		await expect(music).toHaveAttribute("title", "Play the music")
		await record.click()
		await expect(music).toHaveAttribute("title", "Turn music off")

		await music.click()
		await expect(music).not.toHaveClass(/\bon\b/)
		await page.reload()
		await waitForRoom(page)
		await expect(music).toHaveAttribute("title", "Play the music")
	})

	test("turning motion off shows every caption", async ({ page }) => {
		await page.goto("/")
		await waitForRoom(page)
		await page.getByRole("button", { name: "Turn motion off" }).click()
		await expect(page.locator(".palux")).toHaveClass(/still/)
		for (const item of await page.locator("#caps li").all()) {
			await expect(item).toHaveCSS("opacity", "1")
		}
		await expect(page.getByRole("button", { name: "Turn motion on" })).toBeVisible()
	})

	test("reduced motion starts with motion off", async ({ page }) => {
		await page.emulateMedia({ reducedMotion: "reduce" })
		await page.goto("/")
		await expect(page.locator(".palux")).toHaveClass(/still/)
		await expect(page.locator("#stage")).toHaveCSS("position", "relative")
	})

	test("leaving stops the scene, and coming back starts it again", async ({ page }) => {
		const errors: string[] = []
		page.on("pageerror", error => errors.push(error.message))
		await page.addInitScript(() => {
			const request = window.requestAnimationFrame.bind(window)
			const counter = window as unknown as { frames: number }
			counter.frames = 0
			window.requestAnimationFrame = draw => {
				counter.frames++
				return request(draw)
			}
		})
		const frames = () => page.evaluate(() => (window as unknown as { frames: number }).frames)
		await page.goto("/")
		await waitForRoom(page)
		await softNavigate(page, "/login")
		await expect(page).toHaveURL(/\/login/)
		await page.waitForTimeout(500)
		const before = await frames()
		await page.waitForTimeout(500)
		expect((await frames()) - before).toBeLessThan(5)
		await page.goBack()
		await waitForRoom(page)
		expect(errors).toEqual([])
	})

	test("nothing overflows sideways, from phone to desktop", async ({ page }) => {
		for (const width of [320, 390, 768, 1024, 1440]) {
			await page.setViewportSize({ width, height: 800 })
			await page.goto("/")
			expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
		}
	})
})

test("the page survives losing its 3D room", async ({ page }) => {
	await page.route("**/portfolio/room-2.bin.gz", route => route.abort())
	await page.goto("/")
	await expect(page.locator("#stage")).toHaveClass(/bad/)
	await expect(page.getByRole("heading", { level: 1 })).toContainText("PALUX")
})

test.describe("home page without JavaScript", () => {
	test.use({ javaScriptEnabled: false })

	test("still shows every section", async ({ page }) => {
		await page.goto("/")
		for (const name of [
			"Selected work",
			"Fix it once, then make it a rule",
			"What I can do",
			"Experience",
			"Training, talks and events",
			"From freelance projects to leading and training teams",
			"Let’s talk",
		]) {
			await expect(page.getByRole("heading", { name, exact: true })).toBeVisible()
		}
	})
})
