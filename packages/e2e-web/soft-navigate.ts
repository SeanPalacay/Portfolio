import { type Page } from "@playwright/test"

type NextWindow = { next: { router: { push: (path: string) => void } } }

/** Navigate inside the app, as a link does. The public home page has no links into it. */
export const softNavigate = (page: Page, path: string) =>
	page.evaluate(to => (window as unknown as NextWindow).next.router.push(to), path)
