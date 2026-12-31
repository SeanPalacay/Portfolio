import { scrub } from "@/core/motion/scrub"
import type { Stage } from "@/core/motion/use-scene"

import { clamp, ease, mix } from "../scene/world"
import { all, between, drawLine, fade, pageTop, remember } from "./parts"

const ENTERS = 0.86
const DONE = 0.38

export function rulesScene(stage: Stage) {
	const loop = stage.root.querySelector<HTMLElement>(".loop")!
	const steps = all(loop, "li")
	const part = (name: string) => all<SVGElement>(loop, `[data-part="${name}"]`)
	const mistakes = part("mistake")
	const [ring] = part("ring")
	const [wall] = part("wall")
	const [stopped] = part("stopped")
	const projects = part("project")
	const restore = remember(all(loop, "[data-part]"))

	const plays = [
		(progress: number) =>
			mistakes.forEach((mistake, index) => {
				const shown = between(index * 0.33, index * 0.33 + 0.2, progress)
				fade(mistake, shown)
				mistake.style.transform = `scale(${mix(0.4, 1, ease(shown))})`
			}),
		(progress: number) => drawLine(ring!, progress),
		(progress: number) => {
			const dropped = between(0, 0.35, progress)
			fade(wall!, between(0, 0.15, progress))
			wall!.style.transform = `translateY(${-46 * (1 - ease(dropped))}px)`
			const hit = between(0.4, 0.8, progress)
			const back = ease(between(0.8, 1, progress))
			stopped!.style.transform = `translateX(${mix(-78, 25, hit) - 25 * back}px)`
			fade(stopped!, between(0.35, 0.45, progress))
		},
		(progress: number) =>
			projects.forEach((project, index) => {
				const shown = between(index * 0.33, index * 0.33 + 0.3, progress)
				fade(project, shown)
				project.style.transform = `translateX(${-18 * (1 - ease(shown))}px)`
			}),
	]

	let turns: { top: number; from: number; to: number }[] = []

	scrub(stage, {
		id: "rules",
		trigger: loop,
		start: `top ${ENTERS * 100}%`,
		end: "bottom 40%",
		measure: () => {
			const tops = steps.map(step => Math.round(pageTop(step)))
			turns = tops.map((top, index) => {
				const first = tops.indexOf(top)
				const size = tops.filter(other => other === top).length
				return { top, from: (index - first) / size, to: (index - first + 1) / size }
			})
		},
		parts: [
			{
				render: (_, scroll) => {
					const height = window.innerHeight
					turns.forEach(({ top, from, to }, index) => {
						const row = between(ENTERS, DONE, (top - scroll) / height)
						plays[index]!(clamp(between(from, to, row)))
					})
				},
			},
		],
	})
	return restore
}
