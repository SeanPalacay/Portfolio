import type { Lifetime } from "@/core/lib/timing/lifetime"

/** Stops 0 to `ROOM` are the 3D room, `ROOM` to `LAST_STOP` are the drawings inside the screen. */
export const ROOM = 2
export const LAST_STOP = 5

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const ease = (x: number) => x * x * (3 - 2 * x)
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const asset = (name: string) => `/portfolio/${name}`

/** The New Year decorations: from 20 December to 15 January. */
export const isFestive = (day: Date) =>
	(day.getMonth() === 11 && day.getDate() > 19) || (day.getMonth() === 0 && day.getDate() < 16)

/** The second Earth in the sky ends on its own on 1 March 2027. */
export const isDoomed = (day: Date) => day < new Date(2027, 2, 1)

/** An icon button: `on` clears the slash, and the label says what a press does. */
export function showToggle(button: Element, isOn: boolean, label: string) {
	button.classList.toggle("on", isOn)
	button.setAttribute("aria-label", label)
	button.setAttribute("title", label)
}

/** Without a graphics card the browser draws WebGL on the processor, which this scene would block. */
export function hasSoftwareGraphics() {
	const gl = document.createElement("canvas").getContext("webgl2")
	const names = gl?.getExtension("WEBGL_debug_renderer_info")
	const renderer = String(gl?.getParameter(names ? names.UNMASKED_RENDERER_WEBGL : gl.RENDERER))
	gl?.getExtension("WEBGL_lose_context")?.loseContext()
	return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(renderer)
}

/** What the parts of the scene share: elements, the scroll position, and who is talking. */
export function createWorld(root: HTMLElement, lifetime: Lifetime) {
	const find = (id: string) => root.querySelector<HTMLElement>(`#${CSS.escape(id)}`)
	function byId<T extends HTMLElement = HTMLElement>(id: string): T {
		const element = root.querySelector<T>(`#${CSS.escape(id)}`)
		if (!element) throw new Error(`The home page has no #${id}`)
		return element
	}
	const logoPath = root.querySelector("#plx path")?.getAttribute("d") ?? ""

	return {
		...lifetime,
		root,
		find,
		byId,
		logoPath,
		logo: new Path2D(logoPath),
		trip: byId("trip"),
		stage: byId("stage"),
		canvas: byId<HTMLCanvasElement>("c"),
		zoom: byId<HTMLCanvasElement>("z"),
		hint: byId<HTMLButtonElement>("hint"),
		bar: byId("bar").firstElementChild as HTMLElement,
		caps: [...root.querySelectorAll("#caps li")],
		still: matchMedia("(prefers-reduced-motion:reduce)").matches,
		/** Draw less, and only when something changes. */
		isLight: hasSoftwareGraphics(),
		cur: 0,
		mx: 0,
		my: 0,
		px: 0,
		py: 0,
		seen: true,
		shown: -1,
		/** The last position the flat drawings were painted at, or -1 while the room shows. */
		zt: -1,
		drawn: "",
		trainStart: 0,
		filmStart: 0,
		drawLux: null as ((seconds: number) => HTMLCanvasElement) | null,
		deck: { on: false, spin: 0, x: 0, y: 0, r: 0, show: false, mood: 0, beat: 0 },
		luxFace: { level: 0, talk: 0, happy: 0, hover: false, on: false, look: 0, up: 0 },
		luxPos: { x: 0, y: 0, r: 40, show: false },
		duck: (_volume: number) => {},
		pop: (_volume: number, _pan: number) => {},
		holdMusic: (_isHeld: boolean) => {},
		stopRecord: () => {},
		whoosh: () => {},
		portal: (id: string) => find(id)?.scrollIntoView({ behavior: "instant" }),
	}
}

export type World = ReturnType<typeof createWorld>

const CAPTION_STOPS = [0, 1, 3, 4, 5]

export function captionTop({ trip, caps, still }: World, index: number) {
	if (still) return caps[index]!.getBoundingClientRect().top + scrollY - innerHeight * 0.3
	const stop = CAPTION_STOPS[index] ?? 0
	const share = stop === 0 ? 0 : (stop + 0.05) / (LAST_STOP + 0.25)
	return trip.offsetTop + (trip.offsetHeight - innerHeight) * share
}
