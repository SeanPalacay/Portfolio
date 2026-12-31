import { scrub } from "@/core/motion/scrub"
import type { Stage } from "@/core/motion/use-scene"

import { ease } from "../scene/world"
import { all, between, drawLine, light, pageTop, remember } from "./parts"

export function ragScene(stage: Stage) {
	return stage.isWide ? wideScene(stage) : narrowScene(stage)
}

function wideScene(stage: Stage) {
	const drawing = stage.root.querySelector<SVGElement>(".rag svg.wide")!
	const wires = (name: string) => all<SVGElement>(drawing, `[data-wire="${name}"]`)
	const nodes = (name: string) => all<SVGElement>(drawing, `[data-node="${name}"]`)
	const bars = all<SVGElement>(drawing, "[data-rank]")
	const restore = remember(all(drawing, "[data-wire], [data-node], [data-rank]"))

	const steps: [elements: SVGElement[], show: typeof light, from: number, to: number][] = [
		[nodes("question"), light, 0, 0.08],
		[wires("split"), drawLine, 0.06, 0.28],
		[nodes("search"), light, 0.25, 0.34],
		[wires("merge"), drawLine, 0.34, 0.54],
		[nodes("rank"), light, 0.5, 0.58],
		[wires("answer"), drawLine, 0.78, 0.88],
		[nodes("answer"), light, 0.86, 0.98],
	]

	scrub(stage, {
		id: "rag",
		trigger: drawing,
		start: "top 78%",
		end: "center 42%",
		parts: [
			{
				render: progress => {
					for (const [elements, show, from, to] of steps) {
						for (const element of elements) show(element, between(from, to, progress))
					}
					const unsorted = 1 - ease(between(0.58, 0.78, progress))
					for (const bar of bars) {
						bar.style.transform = `translateY(${Number(bar.dataset.rank) * unsorted}px)`
					}
				},
			},
		],
	})
	return restore
}

function narrowScene(stage: Stage) {
	const flow = stage.root.querySelector<HTMLElement>(".flow")!
	const steps = all(flow, "[data-step]")
	const restore = remember(steps)
	let tops: number[] = []

	scrub(stage, {
		id: "rag",
		trigger: flow,
		start: "top 90%",
		end: "bottom 60%",
		measure: () => {
			tops = steps.map(pageTop)
		},
		parts: [
			{
				render: (_, scroll) => {
					const height = window.innerHeight
					steps.forEach((step, index) =>
						light(step, between(height * 0.78, height * 0.64, tops[index]! - scroll))
					)
				},
			},
		],
	})
	return restore
}
