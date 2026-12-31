import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { createLifetime } from "./lifetime"

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

describe("createLifetime", () => {
	it("runs frames, intervals and delays while it lasts", async () => {
		const life = createLifetime()
		const frame = vi.fn()
		const tick = vi.fn()
		const later = vi.fn()
		life.frame(frame)
		life.every(100, tick)
		life.after(50, later)
		const waited = vi.fn()
		void life.wait(80).then(waited)
		await vi.advanceTimersByTimeAsync(250)
		expect(frame).toHaveBeenCalledOnce()
		expect(tick).toHaveBeenCalledTimes(2)
		expect(later).toHaveBeenCalledOnce()
		expect(waited).toHaveBeenCalledOnce()
	})

	it("gives each waiting step a frame of its own, in order", async () => {
		const life = createLifetime()
		const steps: string[] = []
		void life.nextFrame().then(() => steps.push("first"))
		void life.nextFrame().then(() => steps.push("second"))
		await vi.advanceTimersToNextTimerAsync()
		expect(steps).toEqual(["first"])
		await vi.advanceTimersToNextTimerAsync()
		expect(steps).toEqual(["first", "second"])
		life.end()
	})

	it("stops everything at the end, including a frame that requests the next one", async () => {
		const life = createLifetime()
		const calls = vi.fn()
		const loop = () => {
			calls()
			life.frame(loop)
		}
		life.frame(loop)
		life.every(10, calls)
		life.after(10, calls)
		void life.wait(10).then(calls)
		const cleanup = vi.fn()
		life.onEnd(cleanup)
		life.end()
		expect(cleanup).toHaveBeenCalledOnce()
		await vi.advanceTimersByTimeAsync(500)
		expect(calls).not.toHaveBeenCalled()
		expect(vi.getTimerCount()).toBe(0)
	})

	it("starts nothing after the end, and cleans up at once", () => {
		const life = createLifetime()
		life.end()
		const never = vi.fn()
		life.frame(never)
		life.every(10, never)
		life.after(10, never)
		expect(vi.getTimerCount()).toBe(0)
		const cleanup = vi.fn()
		life.onEnd(cleanup)
		expect(cleanup).toHaveBeenCalledOnce()
	})

	it("cancels a single delay", () => {
		const run = vi.fn()
		createLifetime().after(10, run)()
		vi.advanceTimersByTime(20)
		expect(run).not.toHaveBeenCalled()
	})
})
