import { loadAsset } from "@/core/lib/static-asset"

import { asset, showToggle, type World } from "./world"

const STORAGE_KEY = "plx-keys"

/** Real switch recordings, down and up, placed left or right, never twice the same. */
export function createKeySounds(world: World) {
	const MAP: Record<string, [number, number]> = {
			k0: [0.0, 0.13],
			k1: [0.15, 0.13],
			k2: [0.3, 0.13],
			k3: [0.45, 0.13],
			k4: [0.6, 0.13],
			enter: [0.75, 0.17],
			space: [0.94, 0.17],
			back: [1.13, 0.15],
			u0: [1.3, 0.1],
			u1: [1.42, 0.1],
			uenter: [1.54, 0.12],
			uspace: [1.68, 0.12],
			hover: [1.82, 0.09],
			m: [1.93, 0.1],
			mu: [2.05, 0.1],
		},
		HOT = "a,button,summary,[role=button]",
		btns = [...world.root.querySelectorAll(".keysnd")]
	let ac: AudioContext | null = null,
		buf: AudioBuffer | null = null,
		on = true,
		downEl: Element | null = null,
		downAt = 0,
		mouseDown = false,
		lastHover: Element | null = null,
		hoverAt = 0
	const held = new Set<string>()
	try {
		on = localStorage.getItem(STORAGE_KEY) !== "off"
	} catch {
		// Blocked storage: the choice lasts for this visit only.
	}
	const label = () =>
		btns.forEach(b => showToggle(b, on, on ? "Turn key sounds off" : "Turn key sounds on"))
	label()
	world
		.wait(2500)
		.then(() => loadAsset(asset("keys-1.wav"), world.signal))
		.then(b => new OfflineAudioContext(1, 1, 44100).decodeAudioData(b))
		.then(
			b => void (buf = b),
			() => {}
		)
	function wake() {
		if (!ac) {
			const made = (ac = new AudioContext())
			world.onEnd(() => void made.close())
		}
		if (ac.state !== "running") void ac.resume()
	}
	function hit(k: string, x = 0.5, v = 1, rate = 1, wait = 0) {
		if (!on || !buf || !ac) return
		const s = ac.createBufferSource(),
			g = ac.createGain(),
			[at, len] = MAP[k]!
		s.buffer = buf
		s.playbackRate.value = rate * (0.955 + Math.random() * 0.09)
		g.gain.value = v * (0.86 + Math.random() * 0.2)
		s.connect(g)
		if (ac.createStereoPanner) {
			const p = ac.createStereoPanner()
			p.pan.value = (x - 0.5) * 1.3
			g.connect(p)
			p.connect(ac.destination)
		} else g.connect(ac.destination)
		s.start(ac.currentTime + wait, at, len)
	}
	/* the portal: air rushing round, with sparks crackling in it */
	world.whoosh = () => {
		if (!on || !ac) return
		const sound = ac,
			t = sound.currentTime + 0.04,
			T = 1.9,
			n = ac.createBuffer(2, ac.sampleRate * T, ac.sampleRate)
		for (let c = 0; c < 2; c++) {
			const d = n.getChannelData(c)
			for (let i = 0; i < d.length; i++) {
				const k = i / ac.sampleRate
				d[i] = (Math.random() * 2 - 1) * (0.75 + 0.25 * Math.sin(k * 9.5 + c * 1.6))
			}
		}
		const node = (
				b: AudioBuffer,
				type: BiquadFilterType,
				q: number,
				out: AudioNode
			): [AudioParam, AudioParam] => {
				const s = sound.createBufferSource(),
					f = sound.createBiquadFilter(),
					g = sound.createGain()
				s.buffer = b
				f.type = type
				f.Q.value = q
				s.connect(f)
				f.connect(g)
				g.connect(out)
				s.start(t)
				return [f.frequency, g.gain]
			},
			[f, g] = node(n, "bandpass", 0.9, ac.destination)
		f.setValueAtTime(240, t)
		f.exponentialRampToValueAtTime(620, t + 0.5)
		f.exponentialRampToValueAtTime(480, t + 0.75)
		f.exponentialRampToValueAtTime(1700, t + 1.25)
		f.exponentialRampToValueAtTime(260, t + 1.85)
		g.setValueAtTime(0.0001, t)
		g.exponentialRampToValueAtTime(0.07, t + 0.3)
		g.exponentialRampToValueAtTime(0.055, t + 0.7)
		g.exponentialRampToValueAtTime(0.14, t + 1.2)
		g.exponentialRampToValueAtTime(0.0004, t + 1.86)
		const z = ac.createBuffer(2, ac.sampleRate * T, ac.sampleRate)
		for (let c = 0; c < 2; c++) {
			const d = z.getChannelData(c)
			for (let k = 0; k < 150; k++) {
				const at = Math.floor(Math.pow(Math.random(), 0.9) * 1.6 * ac.sampleRate),
					v = Math.pow(Math.random(), 3) * 0.9 + 0.08,
					l = 20 + Math.random() * 90
				for (let i = 0; i < l * 5 && at + i < d.length; i++)
					d[at + i]! += (Math.random() * 2 - 1) * v * Math.exp(-i / l)
			}
		}
		const [hf, hg] = node(z, "highpass", 0.7, ac.destination)
		hf.value = 2600
		hg.setValueAtTime(0.16, t)
		hg.setValueAtTime(0.16, t + 1.1)
		hg.linearRampToValueAtTime(0, t + 1.8)
	}
	const any = (a: string) => a + Math.floor(Math.random() * 5),
		big = (e: Element) => e.matches('#luxhit,#song,#snd,#sndoff,a[href^="mailto"]'),
		X = (e: MouseEvent) => e.clientX / innerWidth
	const press = (el: Element | null, x: number) =>
			el ? (big(el) ? hit("enter", x, 0.8) : hit(any("k"), x, 0.8)) : hit("m", x, 0.3, 1.12),
		lift = (el: Element | null, x: number, w = 0) =>
			el
				? big(el)
					? hit("uenter", x, 0.8, 1, w)
					: hit(`u${Math.random() < 0.5 ? 0 : 1}`, x, 0.85, 1, w)
				: hit("mu", x, 0.35, 1.1, w)
	/* mouse: down and up are two sounds. touch: only when something is tapped, so scrolling stays silent */
	window.addEventListener(
		"pointerdown",
		e => {
			if (e.pointerType !== "mouse") return
			wake()
			mouseDown = true
			downEl = (e.target instanceof Element ? e.target.closest(HOT) : null) || null
			downAt = performance.now()
			press(downEl, X(e))
		},
		{ capture: true, signal: world.signal }
	)
	window.addEventListener(
		"pointerup",
		e => {
			if (e.pointerType !== "mouse" || !mouseDown) return
			mouseDown = false
			lift(downEl, X(e), Math.max(0, 0.055 - (performance.now() - downAt) / 1000))
		},
		{ capture: true, signal: world.signal }
	)
	window.addEventListener(
		"click",
		e => {
			if ((e instanceof PointerEvent && e.pointerType === "mouse") || !e.detail) return
			const el = e.target instanceof Element ? e.target.closest(HOT) : null
			if (!el) return
			wake()
			press(el, X(e))
			lift(el, X(e), 0.075)
		},
		{ capture: true, signal: world.signal }
	)
	/* hover: a tiny tick, once per item */
	window.addEventListener(
		"pointerover",
		e => {
			if (e.pointerType !== "mouse" || mouseDown) return
			const el = (e.target instanceof Element ? e.target.closest(HOT) : null) || null
			if (el === lastHover) return
			lastHover = el
			const n = performance.now()
			if (!el || n - hoverAt < 45 || ac?.state !== "running") return
			hoverAt = n
			hit("hover", X(e), 0.34, 1.15)
		},
		{ capture: true, signal: world.signal }
	)
	/* typing anywhere: every row has its own tone, left keys on the left, right keys on the right */
	const ROWS = [
		"Backquote Digit1 Digit2 Digit3 Digit4 Digit5 Digit6 Digit7 Digit8 Digit9 Digit0 Minus Equal",
		"Tab KeyQ KeyW KeyE KeyR KeyT KeyY KeyU KeyI KeyO KeyP BracketLeft BracketRight Backslash",
		"CapsLock KeyA KeyS KeyD KeyF KeyG KeyH KeyJ KeyK KeyL Semicolon Quote",
		"ShiftLeft KeyZ KeyX KeyC KeyV KeyB KeyN KeyM Comma Period Slash ShiftRight",
	].map(r => r.split(" "))
	const spot = (c: string): [string, number] => {
		for (let i = 0; i < 4; i++) {
			const j = ROWS[i]!.indexOf(c)
			if (j >= 0) return [`k${i + 1}`, j / (ROWS[i]!.length - 1)]
		}
		return /Enter/.test(c)
			? ["enter", 0.9]
			: c === "Space"
				? ["space", 0.5]
				: c === "Backspace" || c === "Delete"
					? ["back", 0.95]
					: ["k0", /Arrow|Page|End|Home/.test(c) ? 0.9 : /Right/.test(c) ? 0.75 : 0.2]
	}
	window.addEventListener(
		"keydown",
		e => {
			if (e.repeat || !e.isTrusted) return
			wake()
			const [k, x] = spot(e.code || "")
			held.add(e.code)
			hit(k, x, 0.8)
		},
		{ capture: true, signal: world.signal }
	)
	window.addEventListener(
		"keyup",
		e => {
			if (!held.delete(e.code)) return
			const [k, x] = spot(e.code || "")
			hit(
				k === "enter" || k === "back"
					? "uenter"
					: k === "space"
						? "uspace"
						: `u${Math.random() < 0.5 ? 0 : 1}`,
				x,
				0.8
			)
		},
		{ capture: true, signal: world.signal }
	)
	window.addEventListener("blur", () => held.clear(), { signal: world.signal })
	btns.forEach(b =>
		b.addEventListener(
			"click",
			() => {
				on = !on
				label()
				if (on) hit("enter", 0.7, 0.8)
				try {
					localStorage.setItem(STORAGE_KEY, on ? "on" : "off")
				} catch {
					// Blocked storage: the choice lasts for this visit only.
				}
			},
			{ signal: world.signal }
		)
	)
}
