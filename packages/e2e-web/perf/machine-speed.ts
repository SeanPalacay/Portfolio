import type { Page } from "@playwright/test"

const CPU_SLOWDOWN = 4
/** How long the task takes on the machine the stored numbers belong to. */
const REFERENCE_MS = 25
const SAMPLES = 5

/** Slows a slow machine less, so each load runs at about the same speed on any runner. */
export function slowdownFor(taskMs: number): number {
	const rate = (CPU_SLOWDOWN * REFERENCE_MS) / taskMs
	return Math.min(CPU_SLOWDOWN * 2, Math.max(1, rate))
}

/** The fastest of a few runs of fixed work, half script and half style and layout. Call it unthrottled. */
export async function timeTask(page: Page): Promise<number> {
	return page.evaluate(samples => {
		const words = Array.from({ length: 20_000 }, (_, i) => String((i * 7919) % 20_011))
		const run = () => {
			const start = performance.now()
			const counts = new Map<string, number>()
			for (const word of [...words].sort()) counts.set(word, word.length + counts.size)
			const box = document.createElement("div")
			box.innerHTML = "<p>one <b>two</b> <i>three</i></p>".repeat(1500)
			document.body.append(box)
			void box.offsetHeight
			box.style.width = "200px"
			void box.offsetHeight
			box.remove()
			return performance.now() - start
		}
		return Math.min(...Array.from({ length: samples }, run))
	}, SAMPLES)
}
