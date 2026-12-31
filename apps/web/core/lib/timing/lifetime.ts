import { assertPositiveDelay } from "./timing"

export type Lifetime = {
	/** Aborts when the lifetime ends. Pass it to listeners and requests. */
	signal: AbortSignal
	frame: (draw: (time: number) => void) => void
	/** Resolves in a frame of its own: callers wait in line, so heavy steps never share one. */
	nextFrame: () => Promise<void>
	every: (ms: number, tick: () => void) => void
	/** Run once after `ms`. Returns a function that cancels it. */
	after: (ms: number, run: () => void) => () => void
	/** Resolves after `ms`, or never when the lifetime ends first. */
	wait: (ms: number) => Promise<void>
	onEnd: (cleanup: () => void) => void
	end: () => void
}

/** Frames, timers and listeners of one imperative scene, all stopped by `end`. */
export function createLifetime(): Lifetime {
	const controller = new AbortController()
	const { signal } = controller
	const frames = new Set<number>()

	const onEnd = (cleanup: () => void) => {
		if (signal.aborted) cleanup()
		else signal.addEventListener("abort", cleanup, { once: true })
	}

	const after = (ms: number, run: () => void) => {
		assertPositiveDelay(ms)
		if (signal.aborted) return () => {}
		const stop = () => {
			clearTimeout(timer)
			signal.removeEventListener("abort", stop)
		}
		const timer = setTimeout(() => {
			stop()
			run()
		}, ms)
		signal.addEventListener("abort", stop, { once: true })
		return stop
	}

	onEnd(() => frames.forEach(id => cancelAnimationFrame(id)))

	const frame = (draw: (time: number) => void) => {
		if (signal.aborted) return
		const id = requestAnimationFrame(time => {
			frames.delete(id)
			draw(time)
		})
		frames.add(id)
	}

	let turn = Promise.resolve()

	return {
		signal,
		frame,
		nextFrame: () => (turn = turn.then(() => new Promise(resolve => frame(() => resolve())))),
		every: (ms, tick) => {
			assertPositiveDelay(ms)
			if (signal.aborted) return
			const interval = setInterval(tick, ms)
			onEnd(() => clearInterval(interval))
		},
		after,
		wait: ms => new Promise(resolve => void after(ms, resolve)),
		onEnd,
		end: () => controller.abort(),
	}
}
