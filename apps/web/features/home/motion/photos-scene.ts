import { gsap } from "@/core/motion/gsap"
import { scrub } from "@/core/motion/scrub"
import type { Stage } from "@/core/motion/use-scene"

import { mix } from "../scene/world"
import { all, remember } from "./parts"

const DEPTH = 0.1

export function photosScene(stage: Stage) {
	if (stage.root.classList.contains("light")) return

	const pictures = all(stage.root, "#people :is(.speaking, .certificate) img")
	const restore = remember(pictures)

	for (const picture of pictures) {
		const frame = picture.parentElement!
		const depth = { now: stage.isArriving ? 0 : DEPTH }
		let at = 0.5
		const draw = () => {
			const shift = mix(-0.5, 0.5, at) * depth.now
			picture.style.transform = `translateY(${shift * 100}%) scale(${1 + depth.now})`
		}
		if (stage.isArriving) {
			gsap.to(depth, { now: DEPTH, duration: 0.7, ease: "power2.inOut", onUpdate: draw })
		}
		scrub(stage, {
			id: `photo-${frame.parentElement!.className}`,
			trigger: frame,
			start: "top bottom",
			end: "bottom top",
			parts: [
				{
					lag: 0.4,
					rest: 0.5,
					render: progress => {
						at = progress
						draw()
					},
				},
			],
		})
	}
	return restore
}
