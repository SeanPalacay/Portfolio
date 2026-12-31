import { scrub } from "@/core/motion/scrub"
import type { Stage } from "@/core/motion/use-scene"

import { mix } from "../scene/world"
import { all, between, fade, remember } from "./parts"

const BEFORE = 30
const AFTER = 7

export function procurementScene(stage: Stage) {
	const project = stage.root.querySelector<HTMLElement>(".procurement")!
	const days = project.querySelector<HTMLElement>(".days")!
	const count = days.querySelector<HTMLElement>("[data-count]")!
	const digits = count.firstChild as Text
	const was = days.querySelector<HTMLElement>("[data-was]")!
	const unit = was.parentElement!
	const bars = all(days, "[data-day]")
	const isHeld = getComputedStyle(project).getPropertyValue("--held").trim() === "1"
	const restore = remember([count, was, unit, ...bars], "data-spent")
	let shown = AFTER
	let digit = 0

	const show = (left: number) => {
		if (left === shown) return
		shown = left
		digits.data = `${left}`
		for (const bar of bars) bar.toggleAttribute("data-spent", Number(bar.dataset.day) > left)
	}

	scrub(stage, {
		id: "procurement",
		...(isHeld
			? { trigger: project.querySelector(".pane")!, start: "top top", end: "bottom bottom" }
			: { trigger: days, start: "top 80%", end: "center 45%" }),
		measure: () => {
			const { data } = digits
			count.style.width = ""
			count.style.flex = "none"
			digits.data = `${AFTER}`
			const { width } = count.getBoundingClientRect()
			digits.data = `${BEFORE}`
			digit = count.getBoundingClientRect().width - width
			digits.data = data
			count.style.width = `${width}px`
		},
		parts: [
			{
				render: progress => {
					const spent = between(0.1, 0.8, progress)
					show(Math.round(mix(BEFORE, AFTER, spent)))
					const aside = 1 - between(0.89, 0.97, spent)
					unit.style.transform = `translateX(${aside * digit}px)`
					fade(was, between(0.8, 0.9, progress))
				},
			},
		],
	})
	return () => {
		digits.data = `${AFTER}`
		restore()
	}
}
