import { scrub } from "@/core/motion/scrub"
import type { Stage } from "@/core/motion/use-scene"

import { all, between, pageTop, remember } from "./parts"

const READER = 0.6
const DOT_CENTER = 19

export function experienceScene(stage: Stage) {
	const spine = stage.root.querySelector<HTMLElement>(".spine")!
	const track = spine.querySelector("i")!
	const line = spine.querySelector<HTMLElement>("[data-line]")!
	const roles = all(spine, "[data-role]")
	const restore = remember([line, ...roles], "data-ahead")
	let top = 0
	let bottom = 0
	let dots: number[] = []

	scrub(stage, {
		id: "experience",
		trigger: track,
		start: `top ${READER * 100}%`,
		end: `bottom ${READER * 100}%`,
		measure: () => {
			top = pageTop(track)
			bottom = top + track.offsetHeight
			dots = roles.map(role => pageTop(role) + DOT_CENTER)
		},
		parts: [
			{
				render: progress => {
					const reader = top + (bottom - top) * progress
					line.style.transform = `scaleY(${between(top, bottom, reader)})`
					roles.forEach((role, index) => role.toggleAttribute("data-ahead", reader < dots[index]!))
				},
			},
		],
	})
	return restore
}
