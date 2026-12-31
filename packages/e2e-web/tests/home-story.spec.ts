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

const setClock = (page: Page, time: string) =>
	page.addInitScript(start => {
		const RealDate = Date
		const ahead = new RealDate(start).getTime() - RealDate.now()
		const now = () => RealDate.now() + ahead
		window.Date = new Proxy(RealDate, {
			construct: (target, args: [number]) =>
				new target(...(args.length ? args : ([now()] as [number]))),
			get: (target, key) => (key === "now" ? now : (Reflect.get(target, key) as unknown)),
		})
	}, time)

const OLD_WORLD = "2026-12-28T12:00:00"
const NEW_WORLD = "2027-02-01T10:00:00"

const caption = (page: Page) => page.locator("#caps li.on")

test.describe("home page story", () => {
	test.beforeEach(({ page }) => setClock(page, NEW_WORLD))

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

	test("the menu stays, and marks the section being read", async ({ page }) => {
		await page.goto("/")
		await waitForRoom(page)
		const menu = page.getByRole("navigation", { name: "Page sections" })
		const current = menu.locator("a[aria-current]")
		await expect(current).toHaveCount(0)
		for (const [section, link] of [
			["#notary", "Work"],
			["#exp", "Experience"],
			["#people", "Experience"],
			["#do", "About"],
			["#contact", "Contact"],
		] as const) {
			await page
				.locator(section)
				.evaluate(element => element.scrollIntoView({ behavior: "instant", block: "start" }))
			await expect(current).toHaveText([link])
			await expect(menu).toBeInViewport({ ratio: 1 })
		}
		await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }))
		await expect(current).toHaveCount(0)
	})

	test("the procurement count follows the scroll, both ways", async ({ page }) => {
		await page.goto("/")
		await waitForRoom(page)
		const project = page.locator("#procurement")
		const days = project.locator("[data-count]")
		const spent = project.locator("[data-spent]")
		const before = () =>
			project.evaluate(element =>
				window.scrollTo({
					top: element.getBoundingClientRect().top + window.scrollY - window.innerHeight,
					behavior: "instant",
				})
			)
		const after = () =>
			project
				.locator(".story")
				.evaluate(element => element.scrollIntoView({ behavior: "instant", block: "end" }))
		await before()
		await expect(days).toHaveText("30")
		await expect(spent).toHaveCount(0)
		await after()
		await expect(days).toHaveText("7")
		await expect(spent).toHaveCount(23)
		await before()
		await expect(days).toHaveText("30")
	})

	test("turning motion off finishes every scene, and on brings them back", async ({ page }) => {
		await page.goto("/")
		await waitForRoom(page)
		const days = page.locator("#procurement [data-count]")
		const signature = page.locator("[data-signature]")
		await expect(days).toHaveText("30")
		await page.getByRole("button", { name: "Turn motion off" }).click()
		await expect(days).toHaveText("7")
		await expect(page.locator("[data-ahead]")).toHaveCount(0)
		await expect(page.locator("[data-sheet]")).toHaveCSS("transform", "none")
		await expect(signature).toHaveCSS("stroke-dashoffset", "0px")
		await page.getByRole("button", { name: "Turn motion on" }).click()
		await expect(days).toHaveText("30")
	})

	test("asking for reduced motion while reading stops the scenes", async ({ page }) => {
		await page.goto("/")
		await waitForRoom(page)
		const days = page.locator("#procurement [data-count]")
		await expect(days).toHaveText("30")
		await page.emulateMedia({ reducedMotion: "reduce" })
		await expect(page.locator(".palux")).toHaveClass(/still/)
		await expect(days).toHaveText("7")
	})

	test("only the caption on screen can be reached with the keyboard", async ({ page }) => {
		await page.goto("/")
		await waitForRoom(page)
		const email = page.getByRole("link", { name: "Email me" })
		await expect(email).toBeVisible()
		await scrollThrough(page, 1)
		await expect(caption(page)).toContainText("Apps that keep working")
		await expect(email).toBeHidden()
	})

	test("typing anywhere finds the exact word", async ({ page }) => {
		await page.goto("/")
		await waitForRoom(page)
		const overlay = page.getByRole("dialog", { name: "Search this page" })
		const input = overlay.getByRole("textbox")
		const status = overlay.getByRole("status")
		const marked = () =>
			page.evaluate(() => {
				const [range] = [...(CSS.highlights.get("find-now") ?? [])] as Range[]
				const box = range?.getBoundingClientRect()
				return box && box.top >= 60 && box.bottom <= innerHeight ? range!.toString() : null
			})

		await expect(overlay).toBeHidden()
		await page.keyboard.type("cum laude")
		await expect(input).toHaveValue("cum laude")
		await expect(status).toHaveText("1 of 1 in Experience")
		await expect.poll(marked).toBe("Cum Laude")

		await input.fill("sync later")
		await expect(status).toHaveText("1 of 1 in Introduction")
		await expect(caption(page)).toContainText("Apps that keep working")

		await input.fill("supreme court")
		await expect(status).toHaveText(/^\d of 3/)
		const first = await status.textContent()
		await page.keyboard.press("ArrowDown")
		await expect(status).not.toHaveText(first!)
		await page.keyboard.press("ArrowUp")
		await expect(status).toHaveText(first!)

		await input.fill("proof of address")
		const label = page.locator("#rag text", { hasText: "proof of address." })
		await expect(label).toHaveCSS("outline-style", "solid")

		await input.fill("zebra")
		await expect(status).toHaveText("Not on this page")
		await expect(label).toHaveCSS("outline-style", "none")

		await input.fill("cum laude")
		await page.keyboard.press("Enter")
		await expect(overlay).toBeHidden()
		await expect.poll(marked).toBe("Cum Laude")
	})

	test("the letters fade when typing stops, and the word stays marked", async ({ page }) => {
		await page.goto("/")
		await waitForRoom(page)
		await page.keyboard.type("mentoring")
		const overlay = page.locator("#find")
		await expect(overlay).toBeVisible()
		await expect(page.locator("#findveil")).toHaveCSS("clip-path", /evenodd.+M.+M/)
		await expect(overlay).toBeHidden({ timeout: 5000 })
		await expect(page.getByText("Thanked for mentoring students")).toBeInViewport()
		expect(await page.evaluate(() => CSS.highlights.has("find-now"))).toBe(true)
		await page.keyboard.type("AI")
		await expect(page.getByRole("dialog").getByRole("textbox")).toHaveValue("AI")
	})

	test("cancelling a search returns to where it started", async ({ page }) => {
		await page.goto("/")
		await waitForRoom(page)
		await page
			.locator("#exp")
			.evaluate(element => element.scrollIntoView({ behavior: "instant", block: "start" }))
		const start = await page.evaluate(() => scrollY)
		await page.keyboard.type("github")
		await expect(page.locator("#findstatus")).toHaveText(/Let’s talk$/)
		await expect.poll(() => page.evaluate(() => scrollY)).not.toBe(start)
		await page.keyboard.press("Escape")
		await expect(page.locator("#find")).toBeHidden()
		expect(await page.evaluate(() => scrollY)).toBe(start)
		expect(await page.evaluate(() => CSS.highlights.size)).toBe(0)
	})

	test("search leaves shortcuts and Space alone, and can stay closed while typing", async ({
		page,
	}) => {
		await page.goto("/")
		await waitForRoom(page)
		const overlay = page.getByRole("dialog", { name: "Search this page" })
		const input = overlay.getByRole("textbox")
		await page.keyboard.press("Control+b")
		await page.keyboard.press("Space")
		await page.keyboard.press("ArrowDown")
		await expect(overlay).toBeHidden()

		await page.keyboard.press("/")
		await expect(input).toBeFocused()
		await expect(input).toHaveValue("")
		await overlay.getByRole("button", { name: "Open when I type" }).click()
		await overlay.getByRole("button", { name: "Cancel search" }).click()
		await page.keyboard.type("work")
		await expect(overlay).toBeHidden()

		await page.reload()
		await waitForRoom(page)
		await page.keyboard.type("work")
		await expect(overlay).toBeHidden()
		await page.getByRole("button", { name: "Search this page" }).click()
		await expect(input).toBeFocused()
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

	test.describe("the tour with Lux", () => {
		const step = (page: Page) => page.locator("#luxstep")
		const next = (page: Page) => page.locator("#luxnext")

		async function takeTour(page: Page) {
			await page.goto("/")
			await waitForRoom(page)
			const lux = page.getByRole("button", { name: "Turn on the hologram" })
			await expect(lux).toBeVisible()
			await lux.press("Enter")
			await expect(page.locator("#luxsay")).toContainText("I'm Lux", { timeout: 10_000 })
			await page.getByRole("button", { name: "Take the tour" }).press("Enter")
			await expect(step(page)).toHaveText("1 of 16")
		}

		test("Next goes through every stop, and Finish leaves you at the contact details", async ({
			page,
		}) => {
			await takeTour(page)
			await expect(next(page)).toBeFocused()
			for (let stop = 2; stop <= 16; stop++) {
				await page.keyboard.press("Enter")
				await expect(step(page)).toHaveText(`${stop} of 16`)
			}
			await expect(page.locator("#luxface")).toBeVisible()
			await expect(page.locator("#contact .mail a")).toBeInViewport()
			await expect(next(page)).toHaveText("Finish")
			await page.keyboard.press("Enter")
			await expect(page.locator("#luxpanel")).not.toHaveClass(/open|tour/)
			await expect(page.locator("#contact")).toBeFocused()
		})

		test("he moves on by himself, even without his voice", async ({ page }) => {
			await page.route("**/voice-6/*.mp3", route => route.abort())
			await takeTour(page)
			await expect(step(page)).toHaveText("2 of 16", { timeout: 20_000 })
			await expect(caption(page)).toContainText("I build AI for real work")
		})

		test("he waits when you scroll, and Skip ends the tour where you are", async ({ page }) => {
			await takeTour(page)
			await next(page).press("Enter")
			await page.mouse.wheel(0, 200)
			await expect(next(page)).toHaveText("Continue")
			const stopped = await page.evaluate(() => scrollY)
			await page.waitForTimeout(600)
			expect(Math.abs((await page.evaluate(() => scrollY)) - stopped)).toBeLessThan(250)
			await expect(step(page)).toHaveText("2 of 16")
			await next(page).press("Enter")
			await expect(step(page)).toHaveText("3 of 16")
			await expect(next(page)).toHaveText("Next")
			await page.getByRole("button", { name: "Skip tour" }).press("Enter")
			await expect(page.locator("#luxpanel")).not.toHaveClass(/open|tour/)
		})

		test("with reduced motion he waits for Next at every stop", async ({ page }) => {
			await page.emulateMedia({ reducedMotion: "reduce" })
			await page.route("**/voice-6/*.mp3", route => route.abort())
			await takeTour(page)
			await page.waitForTimeout(14_000)
			await expect(step(page)).toHaveText("1 of 16")
			await next(page).press("Enter")
			await expect(page.getByRole("heading", { name: "I build AI for real work" })).toBeInViewport()
		})
	})

	test("the page policy allows the record's player", async ({ page }) => {
		await setClock(page, OLD_WORLD)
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
		await setClock(page, OLD_WORLD)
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
		await setClock(page, OLD_WORLD)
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
		await setClock(page, OLD_WORLD)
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

	test("the new world plays its own record", async ({ page }) => {
		await page.route("https://www.youtube-nocookie.com/**", route =>
			route.fulfill({ contentType: "text/html", body: "<p>player</p>" })
		)
		await page.goto("/")
		await waitForRoom(page)
		await expect(page.locator("#count")).toHaveText("Happy New Year 2027")
		await page.getByRole("link", { name: "Play Music All Over Her Body" }).click({ force: true })
		await expect(page.frameLocator("#tv iframe").getByText("player")).toBeVisible()
	})

	for (const motion of ["no-preference", "reduce"] as const) {
		test(`midnight opens the new world, with motion set to ${motion}`, async ({ page }) => {
			test.setTimeout(60_000)
			const errors: string[] = []
			page.on("pageerror", error => errors.push(error.message))
			await page.route("https://www.youtube-nocookie.com/**", route =>
				route.fulfill({ contentType: "text/html", body: "<p>player</p>" })
			)
			await page.emulateMedia({ reducedMotion: motion })
			await setClock(page, "2026-12-31T23:59:40")
			await page.goto("/")
			await expect(page.locator("#count")).toHaveText(/^2027 in 00:00:\d\d$/)
			await expect(page.locator(".palux")).toHaveClass(/final/, { timeout: 20_000 })
			await expect(page.locator(".palux")).toHaveClass(/reborn/, { timeout: 20_000 })
			await expect(page.locator("#greeting")).toHaveText("Happy New Year 2027")
			await expect(page.locator("#dawn")).toBeHidden({ timeout: 20_000 })
			await expect(page.locator("#count")).toHaveText("Happy New Year 2027")
			await expect(page.locator(".palux")).not.toHaveClass(/final/)
			expect(errors).toEqual([])
		})
	}

	test("Lux knows where the reader is in every section", async ({ page }) => {
		const errors: string[] = []
		page.on("pageerror", error => errors.push(error.message))
		await page.goto("/")
		await waitForRoom(page)
		await page.getByRole("button", { name: "Turn on the hologram" }).press("Enter")
		await expect(page.locator("#luxsay")).toContainText("I'm Lux", { timeout: 10_000 })
		for (const id of ["work", "how", "do", "exp", "people", "about", "contact"]) {
			await page
				.locator(`#${id}`)
				.evaluate(element => element.scrollIntoView({ behavior: "instant", block: "start" }))
			await page.waitForTimeout(400)
		}
		expect(errors).toEqual([])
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
	await page.route("**/portfolio/room-3.bin.gz", route => route.abort())
	await page.goto("/")
	await expect(page.locator(".palux")).toHaveClass(/bad/)
	await expect(page.getByRole("heading", { level: 1 })).toContainText("PALUX")
	await expect(page.getByRole("heading", { name: "Apps that keep working" })).toBeVisible()
})

test.describe("home page without JavaScript", () => {
	test.use({ javaScriptEnabled: false })

	test("still shows every section", async ({ page }) => {
		await page.goto("/")
		for (const name of [
			"I build AI for real work",
			"Apps that keep working",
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
