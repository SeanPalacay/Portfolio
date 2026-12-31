import { scrub } from "@/core/motion/scrub"
import type { Stage } from "@/core/motion/use-scene"

import { ease, mix } from "../scene/world"
import { all, between, drawLine, fade, light, remember } from "./parts"

const SEAL_CENTER = "366px, 404px"

const STEPS = [0, 0.14, 0.58, 0.86]

export function notaryScene(stage: Stage) {
	const picture = stage.root.querySelector<HTMLElement>(".notary .sign")!
	const signature = picture.querySelector<SVGElement>("[data-signature]")!
	const seal = picture.querySelector<SVGElement>("[data-seal]")!
	const steps = all(picture, "[data-step]")
	const restore = remember([signature, seal, ...steps])

	scrub(stage, {
		id: "notary",
		trigger: signature,
		start: "center 95%",
		end: "center 52%",
		parts: [
			{
				render: progress => {
					drawLine(signature, between(0.14, 0.54, progress))
					const above = 1 - ease(between(0.56, 0.78, progress))
					fade(seal, between(0.56, 0.62, progress))
					seal.style.transform = `translate(${SEAL_CENTER}) rotate(${mix(0, -14, above)}deg) scale(${mix(1, 1.6, above)}) translate(-366px, -404px)`
					steps.forEach((step, index) =>
						light(step, between(STEPS[index]!, STEPS[index]! + 0.1, progress))
					)
				},
			},
		],
	})
	return restore
}
