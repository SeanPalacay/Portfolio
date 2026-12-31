import type { LineId } from "./lux-lines"
import { captionTop, clamp, ease, mix, type World } from "./world"

type Stop = { id: LineId; place: string; top: (world: World) => number }

const PAUSE_MS = 900
const LEAST_MS = 2600
const IGNORED_KEYS = ["Tab", "Shift", "Control", "Alt", "Meta", "Escape", "Enter"]

const topOf = (element: Element) => element.getBoundingClientRect().top + scrollY

const bring = (selector: string, edge: number, at: number) => (world: World) => {
	const element = [...world.root.querySelectorAll(selector)].find(found => found.checkVisibility())
	if (!element) return scrollY
	return topOf(element) + element.getBoundingClientRect().height * edge - innerHeight * at
}

const heading = (id: LineId): Stop => ({ id, place: id, top: bring(`#${id}`, 0, 0) })

const caption = (id: LineId, index: number): Stop => ({
	id,
	place: "trip",
	top: world => captionTop(world, index),
})

const project = (id: LineId, top: Stop["top"]): Stop => ({ id, place: id, top })

const countdown = (world: World) => {
	const pane = world.root.querySelector<HTMLElement>(".procurement .pane")!
	const isHeld = getComputedStyle(pane.firstElementChild!).position === "sticky"
	return isHeld ? topOf(pane) + pane.offsetHeight - innerHeight : bring(".days", 0.5, 0.44)(world)
}

export const STOPS: Stop[] = [
	{ id: "start", place: "trip", top: () => 0 },
	caption("c1", 1),
	caption("c2", 2),
	caption("c3", 3),
	caption("c4", 4),
	heading("work"),
	project("rag", bring(".rag svg.wide, .flow", 0.5, 0.4)),
	project("notary", bring("[data-signature]", 0.5, 0.5)),
	project("invoicing", bring(".phones", 0.5, 0.5)),
	project("procurement", countdown),
	heading("suite"),
	heading("exp"),
	heading("people"),
	project("how", bring(".loop li:last-child", 0, 0.36)),
	heading("do"),
	heading("about"),
	project("contact", () => document.documentElement.scrollHeight - innerHeight),
]

type Voice = {
	announce: (id: LineId) => void
	narrate: (id: LineId) => Promise<boolean>
	prepare: (id: LineId) => void
	onEnd: () => void
}

export function createTour(world: World, { announce, narrate, prepare, onEnd }: Voice) {
	const { signal } = world
	const panel = world.byId("luxpanel")
	const controls = world.byId("luxtour")
	const next = world.byId("luxnext")
	const step = world.byId("luxstep")
	const bar = world.byId("luxbar")
	let isOn = false
	let isPaused = false
	let at = 0
	let turn = 0
	let trip = 0

	const paint = () => {
		const isLast = at === STOPS.length - 1
		next.textContent = isLast ? "Finish" : isPaused && !world.still ? "Continue" : "Next"
		step.textContent = `${at + 1} of ${STOPS.length}`
		bar.style.transform = `scaleX(${(at + 1) / STOPS.length})`
	}

	const glide = (to: number) =>
		new Promise<void>(resolve => {
			const me = ++trip
			const from = scrollY
			const end = clamp(to, 0, document.documentElement.scrollHeight - innerHeight)
			const distance = Math.abs(end - from)
			if (world.still || distance < 4 || distance > innerHeight * 5) {
				scrollTo({ top: end, behavior: "instant" })
				resolve()
				return
			}
			const length = clamp(800 + distance * 0.75, 900, 3000)
			let start = 0
			const move = (time: number) => {
				if (me !== trip) return resolve()
				start ||= time
				const share = clamp((time - start) / length)
				scrollTo({ top: mix(from, end, ease(share)), behavior: "instant" })
				if (share < 1) world.frame(move)
				else resolve()
			}
			world.frame(move)
		})

	const pause = () => {
		if (!isOn) return
		trip++
		isPaused = true
		paint()
	}

	const visit = async (index: number) => {
		const me = ++turn
		const stop = STOPS[index]!
		at = index
		isPaused = false
		paint()
		const upcoming = STOPS[index + 1]
		if (upcoming) prepare(upcoming.id)
		announce(stop.id)
		prepare(stop.id)
		await glide(stop.top(world))
		if (me !== turn) return
		const [isHeard] = await Promise.all([narrate(stop.id), world.wait(LEAST_MS)])
		if (me !== turn) return
		if (isHeard && !isPaused) await world.wait(PAUSE_MS)
		if (me !== turn) return
		if (!isHeard || isPaused || world.still || !upcoming) pause()
		else void visit(index + 1)
	}

	const end = () => {
		if (!isOn) return
		isOn = false
		turn++
		trip++
		panel.classList.remove("tour")
		controls.hidden = true
		onEnd()
		const place = world.byId(STOPS[at]!.place)
		place.tabIndex = -1
		place.focus({ preventScroll: true })
	}

	const start = () => {
		isOn = true
		panel.classList.add("tour")
		controls.hidden = false
		next.focus({ preventScroll: true })
		void visit(0)
	}

	next.addEventListener(
		"click",
		() => {
			if (at === STOPS.length - 1) end()
			else void visit(at + 1)
		},
		{ signal }
	)
	world.byId("luxskip").addEventListener("click", end, { signal })
	world.hint.addEventListener("click", pause, { signal })
	for (const gesture of ["wheel", "touchmove"]) {
		window.addEventListener(gesture, pause, { passive: true, signal })
	}
	window.addEventListener(
		"pointerdown",
		event => {
			const { target } = event
			const isLink = target instanceof Element && target.closest('a[href^="#"]')
			if (isLink || target === document.documentElement) pause()
		},
		{ signal }
	)
	window.addEventListener(
		"keydown",
		event => {
			const isPress = event.key === " " && event.target instanceof HTMLButtonElement
			if (!isPress && !IGNORED_KEYS.includes(event.key)) pause()
		},
		{ capture: true, signal }
	)

	return { start, end, isOn: () => isOn }
}
