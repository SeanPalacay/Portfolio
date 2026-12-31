import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { ThemeProvider } from "next-themes"
import { afterEach, beforeEach, expect, it, vi } from "vitest"

import { ThemeToggle } from "./theme-toggle"

beforeEach(() => {
	vi.stubGlobal("matchMedia", () => ({
		matches: false,
		addListener: vi.fn(),
		removeListener: vi.fn(),
	}))
})

afterEach(() => {
	cleanup()
	localStorage.clear()
	vi.unstubAllGlobals()
})

it("changes the theme with transitions off, and turns them back on", async () => {
	const stylesAtChange: number[] = []
	render(
		<ThemeProvider attribute="class" defaultTheme="light">
			<ThemeToggle />
		</ThemeProvider>
	)
	const root = document.documentElement
	const count = () => document.head.querySelectorAll("style").length
	const before = count()
	const add = vi.spyOn(root.classList, "add").mockImplementation(function (
		this: DOMTokenList,
		...names: string[]
	) {
		stylesAtChange.push(count() - before)
		root.className = names.join(" ")
	})
	fireEvent.click(screen.getByRole("button", { name: "Switch to dark theme" }))
	add.mockRestore()
	expect(root.className).toBe("dark")
	expect(stylesAtChange).toEqual([1])
	expect(count()).toBe(before)
	expect(await screen.findByRole("button", { name: "Switch to light theme" })).toBeDefined()
})
