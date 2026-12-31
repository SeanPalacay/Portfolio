import { scrub } from "@/core/motion/scrub"
import type { Stage } from "@/core/motion/use-scene"

import { all, between, drawLine, fade, pageTop, remember } from "./parts"

export function contactScene(stage: Stage) {
	if (stage.root.classList.contains("light")) return

	const section = stage.root.querySelector<HTMLElement>("#contact")!
	const mark = section.querySelector<SVGSVGElement>(".mark")!
	let lines: SVGElement[] = []
	let stars: SVGElement[] = []
	let restore = () => {}
	let from = 0
	let to = 1
	let shown = 1

	const draw = () => {
		lines.forEach((line, index) =>
			drawLine(line, between(index / lines.length, (index + 1) / lines.length, shown))
		)
		stars.forEach((star, index) => {
			const lights = (index / stars.length) * 0.94
			fade(star, between(lights, lights + 0.06, shown))
		})
	}
	const collect = () => {
		lines = all<SVGElement>(mark, "path")
		stars = all<SVGElement>(mark, "g")
		restore = remember([...lines, ...stars])
	}
	collect()

	const arrival = new MutationObserver(() => {
		collect()
		draw()
	})
	arrival.observe(mark, { childList: true })

	scrub(stage, {
		id: "contact",
		trigger: section,
		start: "top bottom",
		end: "bottom bottom",
		measure: () => {
			const height = window.innerHeight
			const size = mark.getBoundingClientRect().height
			const top = pageTop(mark)
			const lastScroll = pageTop(section) + section.offsetHeight - height
			to = Math.min(top + size / 2 - height * 0.45, lastScroll - 40)
			from = Math.min(top - height * 0.85, to - 240)
		},
		parts: [
			{
				render: (_, scroll) => {
					shown = between(from, to, scroll)
					draw()
				},
			},
		],
	})
	return () => {
		arrival.disconnect()
		restore()
	}
}
