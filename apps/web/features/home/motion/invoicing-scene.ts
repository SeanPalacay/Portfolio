import { scrub } from "@/core/motion/scrub"
import type { Stage } from "@/core/motion/use-scene"

import { ease } from "../scene/world"
import { all, between, fade, remember } from "./parts"

export function invoicingScene(stage: Stage) {
	const phones = stage.root.querySelector<HTMLElement>(".phones")!
	const signal = phones.querySelector<HTMLElement>(".signal")!
	const packets = all(phones, "[data-packet]")
	const drafts = all<SVGElement>(phones, "[data-draft]")
	const synced = all<SVGElement>(phones, "[data-synced]")
	const restore = remember([...packets, ...drafts, ...synced])
	let distance = 0
	let radius = 0

	scrub(stage, {
		id: "invoicing",
		trigger: phones,
		start: "top 72%",
		end: "center 52%",
		measure: () => {
			distance = signal.offsetWidth
			radius = packets[0]!.offsetWidth / 2
		},
		parts: [
			{
				render: progress => {
					packets.forEach((packet, index) => {
						const leaves = 0.04 + index * 0.27
						const way = between(leaves, leaves + 0.24, progress)
						packet.style.transform = `translateX(${ease(way) * distance - radius}px)`
						fade(packet, between(0, 0.15, way) * between(1, 0.85, way))
					})
					drafts.forEach((draft, index) => {
						const lands = index < packets.length ? 0.27 + index * 0.27 : 0.9
						fade(draft, between(lands + 0.03, lands, progress))
						fade(synced[index]!, between(lands + 0.03, lands + 0.06, progress))
					})
				},
			},
		],
	})
	return restore
}
