import { describe, expect, it } from "vitest"

import { readPlayerMessage } from "./record-player"

const update = (payload: object) => readPlayerMessage({ type: "playback_update", payload })

describe("readPlayerMessage", () => {
	it("tells playing from paused", () => {
		expect(readPlayerMessage({ type: "ready" })).toBe("ready")
		expect(update({ isPaused: false, position: 1400, duration: 20993 })).toBe("playing")
		expect(update({ isPaused: true, position: 1400, duration: 20993 })).toBe("silent")
	})

	it("is silent at the end, which Spotify does not report as a pause", () => {
		expect(update({ isPaused: false, position: 20993, duration: 20993 })).toBe("silent")
	})

	it("ignores anything else", () => {
		for (const data of [null, "ready", 3, {}, { type: "playback_started" }]) {
			expect(readPlayerMessage(data)).toBeNull()
		}
		expect(readPlayerMessage({ type: "playback_update" })).toBe("silent")
	})
})
