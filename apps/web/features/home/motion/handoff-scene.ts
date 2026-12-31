import { scrub } from "@/core/motion/scrub"
import type { Stage } from "@/core/motion/use-scene"

import { mix } from "../scene/world"
import { between, remember } from "./parts"

const PHONE = { onNarrow: 0.8, onWide: 0.42 }

export function handoffScene(stage: Stage) {
	const sheet = stage.root.querySelector<HTMLElement>("[data-sheet]")!
	const restore = remember([sheet])
	let phone = PHONE.onNarrow

	scrub(stage, {
		id: "handoff",
		trigger: sheet.parentElement!,
		start: "top bottom",
		end: "top 15%",
		measure: () => {
			phone = mix(PHONE.onNarrow, PHONE.onWide, between(480, 1200, window.innerWidth))
		},
		parts: [
			{
				render: progress => {
					sheet.style.transform = progress < 1 ? `scale(${mix(phone, 1, progress)})` : "none"
				},
			},
		],
	})
	return restore
}
