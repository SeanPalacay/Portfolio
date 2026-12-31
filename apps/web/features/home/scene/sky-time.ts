import { env } from "@/env"

export type Sky = {
	/** 0 at night, 1 by day. */
	light: number
	/** How orange the sky is: 1 in the middle of a sunrise or a sunset. */
	glow: number
	/** 0 below the clouds, 1 at full height. */
	sun: number
	moon: number
}

const between = (hour: number, from: number, to: number) => {
	const share = Math.min(1, Math.max(0, (hour - from) / (to - from)))
	return share * share * (3 - 2 * share)
}

/** Up during [rise, up], down during [set, down], in hours. */
const window = (hour: number, rise: number, up: number, set: number, down: number) =>
	between(hour, rise, up) * (1 - between(hour, set, down))

/** The sky at an hour of the day: sunrise from 5:15 to 7:30, sunset from 16:45 to 19:00. */
export function skyAt(hour: number): Sky {
	return {
		light: window(hour, 5.25, 6.75, 17.25, 18.75),
		glow: Math.max(window(hour, 5, 6, 6.5, 8.5), window(hour, 15.75, 17.5, 18, 19.25)),
		sun: window(hour, 5.5, 7.5, 16.75, 18.5),
		moon: 1 - window(hour, 4.5, 5.5, 18.5, 19.75),
	}
}

/**
 * The visitor's own time in hours. In development, `&hour=5` sets it and `&speed=600` makes
 * every second count as 600.
 */
export function createClock(search: string) {
	const params = new URLSearchParams(search)
	const now = () => {
		const time = new Date()
		return time.getHours() + time.getMinutes() / 60 + time.getSeconds() / 3600
	}
	if (env.NODE_ENV === "production" || !params.has("midnight")) return now
	const from = Number(params.get("hour") ?? 0)
	const speed = Number(params.get("speed") ?? 1)
	const startedAt = Date.now()
	return () => (from + ((Date.now() - startedAt) / 3_600_000) * speed) % 24
}
