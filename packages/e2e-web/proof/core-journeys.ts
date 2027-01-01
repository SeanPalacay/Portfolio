import { expect, type Page } from "@playwright/test"

import { ACCOUNTS, signInRetryDelayMs, signOutToLogin } from "../fixtures.ts"
import { readScalarBundle } from "../scalar-bundle.ts"
import { gotoAndSettle } from "../service-worker.ts"
import type { ProofJourney } from "./journey.ts"

const loginButton = (page: Page) => page.getByRole("button", { name: /^login$/i })
const password = (page: Page) => page.getByLabel("Password", { exact: true })

async function followSignUp(page: Page) {
	await page.getByRole("link", { name: /sign up/i }).click()
	await expect(page).toHaveURL("/register")
	await expect(page.getByRole("heading", { name: /create an account/i })).toBeVisible()
}

async function followSignIn(page: Page) {
	await page.getByRole("link", { name: /sign in/i }).click()
	await expect(page).toHaveURL("/login")
	await expect(loginButton(page)).toBeVisible()
}

async function checkDashboard(page: Page) {
	await expect(page).toHaveURL("/dashboard")
	await expect(
		page.locator('[data-slot="breadcrumb-page"]', { hasText: /dashboard/i })
	).toBeVisible()
}

async function checkRedirect(page: Page, path: string) {
	await page.goto(path)
	await expect(page, "Run the web app with a reachable session service").toHaveURL(
		/\/login(?:\?|$)/
	)
	await expect(loginButton(page)).toBeVisible()
}

function guardJourney(path: "/dashboard" | "/examples/todos"): ProofJourney {
	return async ({ page, step }) => {
		await step(async () => {
			await checkRedirect(page, path)
		})
		await step(async () => {
			const origin = process.env.APP_PROVE_UNAVAILABLE_URL
			if (!origin)
				throw new Error(
					"Set APP_PROVE_UNAVAILABLE_URL to a second web app with an unreachable session service."
				)
			const url = new URL(path, origin)
			await page.goto(url.href)
			await expect(page, "The second web app must have an unreachable session service").toHaveURL(
				url.href
			)
			if (path === "/dashboard") {
				await expect(page.getByTestId("session-unavailable")).toBeVisible()
			} else {
				await expect(page.getByText("Todos API Example")).toBeVisible()
			}
		})
	}
}

export const coreJourneys: Record<string, ProofJourney> = {
	"public-home": async ({ page, step }) => {
		await step(async () => {
			await page.goto("/")
			await expect(page).toHaveURL("/")
		})
		await step(async () => {
			await expect(page.getByRole("heading", { level: 1 })).toContainText("PALUX")
			await expect(page.getByText(/Technical lead and full-stack engineer/)).toBeVisible()
			await expect(page.getByRole("link", { name: "See the work" })).toBeVisible()
			await expect(page.getByRole("link", { name: "Email me" })).toBeVisible()
			await expect(page.getByRole("heading", { name: "Selected work" })).toBeVisible()
			await expect(page.getByRole("link", { name: /^login$/i })).toHaveCount(0)
		})
		await step(async () => {
			const image = await page.locator('meta[property="og:image"]').getAttribute("content")
			if (!image) throw new Error("The home page has no Open Graph image.")
			await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute("content", image)
			const response = await page.goto(new URL(image).pathname)
			expect(response?.status()).toBe(200)
			await expect(page.locator("img")).toHaveJSProperty("naturalWidth", 1200)
			await expect(page.locator("img")).toHaveJSProperty("naturalHeight", 630)
		})
	},
	"home-story": async ({ page, step }) => {
		await step(async () => {
			await page.setViewportSize({ width: 1440, height: 900 })
			await page.goto("/")
			await expect(page.locator("#c")).toHaveClass(/up/, { timeout: 30_000 })
			await page.locator("#trip").evaluate((trip: HTMLElement) => {
				window.scrollTo({
					top: (trip.offsetHeight - window.innerHeight) * 0.6,
					behavior: "instant",
				})
			})
			await expect(page.locator("#caps li.on")).toContainText("Systems people rely on")
		})
		await step(async () => {
			await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }))
			await page.getByRole("link", { name: "Experience" }).click()
			await expect(page).toHaveURL("/#exp")
			await expect(page.getByRole("heading", { name: "Experience" })).toBeInViewport()
			await expect(page.locator("#top a[aria-current]")).toHaveText("Experience")
		})
		await step(async () => {
			const project = page.locator("#procurement")
			const days = project.locator("[data-count]")
			await project.evaluate(element =>
				window.scrollTo({
					top: element.getBoundingClientRect().top + window.scrollY - window.innerHeight,
					behavior: "instant",
				})
			)
			await expect(days).toHaveText("30")
			await project
				.locator(".story")
				.evaluate(element => element.scrollIntoView({ behavior: "instant", block: "end" }))
			await expect(days).toHaveText("7")
		})
		await step(async () => {
			await page.keyboard.type("cum laude")
			await expect(page.locator("#findstatus")).toHaveText("1 of 1 in Experience")
			await page.keyboard.press("Enter")
			await expect(page.locator("#find")).toBeHidden()
			await expect(page.getByRole("heading", { name: "Cum Laude" })).toBeInViewport()
		})
		await step(async () => {
			await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }))
			await expect
				.poll(() =>
					page.locator("#luxhit").evaluate(button => {
						const { x, y, width, height } = button.getBoundingClientRect()
						return document.elementFromPoint(x + width / 2, y + height / 2) === button
					})
				)
				.toBe(true)
			// The button follows a hologram that never stops moving.
			await page.getByRole("button", { name: "Turn on the hologram" }).click({ force: true })
			await expect(page.locator("#luxsay")).toContainText("I'm Lux", { timeout: 10_000 })
		})
		await step(async () => {
			await page.getByRole("button", { name: "Take the tour" }).press("Enter")
			await expect(page.locator("#luxstep")).toHaveText("1 of 17")
			await page.locator("#luxnext").press("Enter")
			await expect(page.locator("#luxstep")).toHaveText("2 of 17")
			await expect(page.locator("#caps li.on")).toContainText("I build AI for real work")
			await page.getByRole("button", { name: "Skip tour" }).press("Enter")
			await expect(page.locator("#luxpanel")).not.toHaveClass(/open/)
			await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }))
		})
		await step(async () => {
			await page.getByRole("button", { name: "Turn motion off" }).click()
			await expect(page.locator(".palux")).toHaveClass(/still/)
			await expect(page.getByRole("heading", { name: "Apps that keep working" })).toHaveCSS(
				"opacity",
				"1"
			)
			await expect(page.locator("#procurement [data-count]")).toHaveText("7")
		})
	},
	"auth-navigation": async ({ page, step }) => {
		await step(async () => {
			await page.goto("/login")
			await followSignUp(page)
		})
		await step(async () => {
			await followSignIn(page)
		})
	},
	"login": async ({ page, step }) => {
		const email = page.getByLabel(/email/i)
		await step(async () => {
			await page.goto("/login")
			await expect(page.getByRole("heading", { name: /welcome back/i })).toBeVisible()
			await expect(email).toBeVisible()
			await expect(password(page)).toBeVisible()
		})
		await step(async () => {
			await email.fill("not-an-email")
			await password(page).fill("")
			await loginButton(page).click()
			await expect(page).toHaveURL("/login")
			expect(await email.evaluate((el: HTMLInputElement) => el.validity.typeMismatch)).toBe(true)
			expect(
				await password(page).evaluate((el: HTMLInputElement) => el.validity.valueMissing)
			).toBe(true)
		})
	},
	"login-rejected": async ({ page, step }) => {
		let status = 0
		await step(async () => {
			await gotoAndSettle(page, "/login")
			for (let attempt = 1; attempt <= 3; attempt++) {
				await page.getByLabel(/email/i).fill(ACCOUNTS.userA.email)
				await password(page).fill("WrongPassword123")
				const [response] = await Promise.all([
					page.waitForResponse(
						res => res.url().includes("sign-in/email") && res.request().method() === "POST"
					),
					loginButton(page).click(),
				])
				status = response.status()
				if (status !== 429 || attempt === 3) break
				await page.waitForTimeout(signInRetryDelayMs(response.headers()["x-retry-after"]))
			}
		})
		await step(async () => {
			expect(status, "The auth service must reject the incorrect password").toBe(401)
			await expect(page).toHaveURL("/login")
			const banner = page.getByTestId("login-error")
			await expect(banner).toBeVisible()
			await expect(banner).toHaveAttribute("role", "alert")
			await expect(banner).toHaveText(/invalid|incorrect|failed to sign in/i)
		})
	},
	"registration-form": async ({ page, step }) => {
		await step(async () => {
			await page.goto("/login")
			await followSignUp(page)
			await expect(page.getByLabel(/name/i)).toBeVisible()
			await expect(page.getByLabel(/email/i)).toBeVisible()
			await expect(password(page)).toBeVisible()
			await expect(page.getByRole("button", { name: /create account/i })).toBeVisible()
		})
		await step(async () => {
			await followSignIn(page)
		})
	},
	"forgot-password": async ({ page, step }) => {
		await step(async () => {
			await page.goto("/login")
			await page.getByRole("link", { name: "Forgot your password?" }).click()
			await expect(page).toHaveURL("/forgot-password")
		})
		await step(async () => {
			await expect(page.getByLabel("Email")).toBeVisible()
			await expect(page.getByRole("button", { name: "Send reset link" })).toBeVisible()
			await page.getByRole("link", { name: "Back to login" }).click()
			await expect(page).toHaveURL("/login")
		})
	},
	"signed-in-home": async ({ page, step }) => {
		await step(async () => {
			await page.goto("/")
			await expect(page).toHaveURL("/")
		})
		await step(async () => {
			await expect(page.locator("p").filter({ hasText: /^Hello\s/ })).toContainText(
				ACCOUNTS.userA.name
			)
			await expect(page.getByRole("button", { name: /logout/i })).toBeVisible()
			await expect(page.getByRole("link", { name: /^login$/i })).not.toBeVisible()
		})
	},
	"revisit-login": async ({ page, step }) => {
		await step(async () => {
			await page.goto("/")
			await expect(page.getByRole("button", { name: /logout/i })).toBeVisible()
			await page.goto("/login")
			await expect(loginButton(page)).toBeVisible()
		})
		await step(async () => {
			await page.goto("/dashboard")
			await checkDashboard(page)
		})
	},
	"dashboard": async ({ page, step }) => {
		await step(async () => {
			await page.goto("/dashboard")
			await checkDashboard(page)
		})
	},
	"dashboard-guard": guardJourney("/dashboard"),
	"todos-example-guard": guardJourney("/examples/todos"),
	"session-details": async ({ page, step }) => {
		await step(async () => {
			await page.goto("/session")
			await expect(page.getByText("Server Session")).toBeVisible()
			await expect(page.getByText("Client Session")).toBeVisible()
		})
		await step(async () => {
			await expect(page.locator("pre").first()).toContainText(ACCOUNTS.userA.email)
		})
	},
	"account": async ({ page, step }) => {
		await step(async () => {
			await page.goto("/account")
			await expect(
				page.getByText("Profile and account settings will be available here soon.")
			).toBeVisible()
		})
		await step(async () => {
			await page.getByRole("link", { name: "Back to dashboard" }).click()
			await checkDashboard(page)
		})
	},
	"sign-out": async ({ page, step }) => {
		await step(async () => {
			await gotoAndSettle(page, "/")
			await signOutToLogin(page)
		})
		await step(async () => {
			await checkRedirect(page, "/dashboard")
		})
	},
	"privacy": async ({ page, step }) => {
		await step(async () => {
			await page.goto("/privacy")
			await expect(page.getByRole("heading", { name: "Privacy Policy" })).toBeVisible()
			await expect(page.getByRole("heading", { name: "Deleting your account" })).toBeVisible()
		})
	},
	"sentry-diagnostics": async ({ page, step }) => {
		await step(async () => {
			const response = await page.goto("/sentry-diagnostics")
			expect(response?.status(), "Use a production web build").toBe(404)
			await expect(page.getByRole("heading", { name: "Sentry diagnostics" })).not.toBeVisible()
		})
	},
	"api-reference": async ({ page, step }) => {
		const bundle = readScalarBundle()
		const statuses: number[] = []
		let policy = ""
		await step(async () => {
			const auth = process.env.E2E_AUTH_API_URL
			const docs = process.env.E2E_API_DOCS_URL ?? (auth && new URL("/api/v1/docs", auth).href)
			if (!docs) throw new Error("Set E2E_API_DOCS_URL to a backend with documentation enabled.")
			page.on("response", response => {
				if (response.url() === bundle.url) statuses.push(response.status())
			})
			const response = await page.goto(docs)
			expect(response?.status(), "Enable API documentation on the backend").toBe(200)
			policy = response?.headers()["content-security-policy"] ?? ""
		})
		await step(async () => {
			await expect(page.locator("#app")).toContainText("API Documentation v1", { timeout: 30_000 })
			await expect(page.locator("#app")).toContainText(/health check/i)
			const script = page.locator(`script[src="${bundle.url}"]`)
			await expect(script).toHaveAttribute("integrity", bundle.integrity)
			await expect(script).toHaveAttribute("crossorigin", "anonymous")
			expect(statuses).toContain(200)
			expect(policy).toContain("default-src 'none'")
			expect(policy).toContain(bundle.url)
			expect(policy).not.toMatch(/script-src[^;]*'unsafe-(inline|eval)'/)
		})
	},
}
