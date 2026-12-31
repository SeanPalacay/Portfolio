"use client"

import type { ReactNode } from "react"

import { logger } from "@/core/lib/logger"
import { createLifetime } from "@/core/lib/timing/lifetime"

/** The scene arrives after the page. Without it, the page still reads from top to bottom. */
function runScene(root: HTMLDivElement) {
	const lifetime = createLifetime()
	import("../scene/start-scene")
		.then(({ startScene }) => {
			if (!lifetime.signal.aborted) return startScene(root, lifetime)
		})
		.catch((error: unknown) => {
			root.querySelector("#stage")?.classList.add("bad")
			logger.error("The home page scene did not start", error)
		})
	return lifetime.end
}

export function SceneRoot({ children }: { children: ReactNode }) {
	return (
		<div className="palux" ref={runScene}>
			{children}
		</div>
	)
}
