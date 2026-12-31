import { describe, expect, it } from "vitest"

import { skyAt } from "./sky-time"

describe("skyAt", () => {
	it("has only a moon at night and only a sun by day", () => {
		for (const hour of [0, 3, 22, 23.99])
			expect(skyAt(hour)).toEqual({ light: 0, glow: 0, sun: 0, moon: 1 })
		for (const hour of [9, 12, 15])
			expect(skyAt(hour)).toEqual({ light: 1, glow: 0, sun: 1, moon: 0 })
	})

	it("glows at sunrise and at sunset", () => {
		expect(skyAt(6.25).glow).toBe(1)
		expect(skyAt(17.75).glow).toBe(1)
	})

	it("never jumps, not even at midnight", () => {
		for (let minute = 0; minute < 24 * 60; minute++) {
			const before = skyAt(minute / 60)
			const after = skyAt(((minute + 1) / 60) % 24)
			for (const part of ["light", "glow", "sun", "moon"] as const)
				expect(Math.abs(after[part] - before[part])).toBeLessThan(0.04)
		}
	})
})
