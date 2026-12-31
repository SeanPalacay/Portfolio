import { loadAsset } from "@/core/lib/static-asset"

import { isLine, LINES, type LineId } from "./lux-lines"
import { createTour } from "./tour"
import { asset, isFestive, type World } from "./world"

/** Lux, the hologram in the room. Recorded lines, spoken only after a click. */
export function createHologram(world: World) {
	const hit = world.byId("luxhit"),
		panel = world.byId("luxpanel"),
		say = world.byId("luxsay"),
		asks = world.byId("luxasks"),
		face = world.byId<HTMLCanvasElement>("luxface"),
		faceBrush = face.getContext("2d")!,
		fest = isFestive(new Date())
	let sound: { ac: AudioContext; an: AnalyserNode; data: Uint8Array<ArrayBuffer> } | null = null,
		on = false,
		src: AudioBufferSourceNode | null = null,
		cancelHide = () => {},
		cutShort = () => {},
		last = "",
		since = 0,
		turn = 0
	const said = new Set<string>(),
		bufs: Record<string, AudioBuffer> = {}
	const close = () => panel.classList.remove("open"),
		open = (t: string, ms: number, ask: boolean) => {
			cancelHide()
			say.textContent = t
			asks.hidden = !ask
			panel.classList.add("open")
			if (ms) cancelHide = world.after(ms, close)
		}
	const stop = () => {
		turn++
		if (src) {
			src.onended = null
			src.stop()
			src = null
		}
		cutShort()
		world.duck(1)
	}
	const recording = async (id: LineId, ac: AudioContext) =>
		(bufs[id] ??= await ac.decodeAudioData(
			await loadAsset(asset(`voice-6/${id}.mp3`), world.signal)
		))
	const play = async (id: LineId, onDone: () => void) => {
		const me = turn
		if (!sound) return null
		const { ac, an } = sound
		const buffer = await recording(id, ac)
		if (me !== turn || !on) return null
		const voice = ac.createBufferSource()
		voice.buffer = buffer
		voice.connect(an)
		voice.onended = () => {
			src = null
			world.duck(1)
			onDone()
		}
		voice.start(ac.currentTime + 0.05)
		src = voice
		world.duck(0.28)
		return buffer.duration
	}
	const announce = (id: LineId) => {
		stop()
		open(LINES[id], 0, false)
		panel.classList.add("moving")
	}
	const narrate = async (id: LineId) => {
		stop()
		panel.classList.remove("moving")
		const me = turn
		const text = LINES[id]
		open(text, 0, false)
		const heard = new Promise<boolean>(resolve => {
			cutShort = () => resolve(false)
			play(id, () => resolve(true))
				.catch(() => null)
				.then(async length => {
					if (length !== null || me !== turn) return
					await world.wait(text.length * 65)
					resolve(me === turn)
				})
				.catch(() => resolve(false))
		})
		return heard
	}
	const tour = createTour(world, {
		announce,
		narrate,
		prepare: id => {
			if (sound) recording(id, sound.ac).catch(() => {})
		},
		onEnd: () => {
			stop()
			panel.classList.remove("moving")
			close()
			for (const id of Object.keys(LINES)) said.add(id)
			last = where()
		},
	})
	const inRoom = () => world.trip.getBoundingClientRect().bottom > innerHeight * 0.5
	const where = () => {
		if (inRoom()) return ["hi", "c1", "c2", "c3", "c4"][Math.max(0, world.shown)] || "hi"
		const y = innerHeight * 0.5
		for (const k of ["work", "how", "do", "exp", "people", "about", "contact"]) {
			const r = world.byId(k).getBoundingClientRect()
			if (r.top < y && r.bottom > y) return k
		}
		return ""
	}
	async function speak(k: LineId, ask: boolean, wait = 0) {
		stop()
		const me = turn,
			id = k === "hi" && fest && world.newYear.reborn ? "ny" : k,
			text = LINES[id]
		said.add(k)
		if (wait) {
			const t0 = Date.now()
			while (world.luxFace.up < 0.97 && Date.now() - t0 < 4000) await world.wait(60)
		}
		if (!on || me !== turn || !sound) return
		open(text, ask ? 0 : 9000, ask)
		const length = await play(id, () => {}).catch(() => null)
		if (length !== null && !ask) open(text, length * 1000 + 1600, false)
	}
	const quiet = () => {
		on = false
		world.luxFace.on = false
		stop()
		close()
		hit.classList.remove("met")
		hit.setAttribute("aria-label", "Turn on the hologram")
		hit.focus({ preventScroll: true })
	}
	hit.addEventListener(
		"click",
		() => {
			world.luxFace.happy = 1
			if (tour.isOn()) return
			hit.classList.add("met")
			if (!sound) {
				const ac = new AudioContext(),
					an = ac.createAnalyser()
				an.fftSize = 512
				an.connect(ac.destination)
				sound = { ac, an, data: new Uint8Array(256) }
				world.onEnd(() => void ac.close())
			}
			const { ac } = sound
			void ac.resume()
			const first = !on
			on = true
			world.luxFace.on = true
			last = where()
			if (first) {
				said.clear()
				said.add(last)
			}
			if (first && !world.still) {
				const t = ac.currentTime + 0.02
				;(
					[
						[196, 784, 0.9, 0.09],
						[392, 1175, 1, 0.05],
					] as const
				).forEach(([a, b, l, v]) => {
					const o = ac.createOscillator(),
						g = ac.createGain()
					o.frequency.setValueAtTime(a, t)
					o.frequency.exponentialRampToValueAtTime(b, t + l)
					g.gain.setValueAtTime(0, t)
					g.gain.linearRampToValueAtTime(v, t + 0.12)
					g.gain.exponentialRampToValueAtTime(0.0005, t + l + 0.35)
					o.connect(g)
					g.connect(ac.destination)
					o.start(t)
					o.stop(t + l + 0.4)
				})
			}
			hit.setAttribute("aria-label", "Talk to Lux")
			world.byId("luxgo").hidden = true
			for (const ask of asks.children) ask.removeAttribute("aria-current")
			void speak(first ? "hi" : "again", true, first ? (world.still ? 0 : 1150) : 0)
		},
		{ signal: world.signal }
	)
	for (const f of ["pointerenter", "focus"])
		hit.addEventListener(f, () => (world.luxFace.hover = true), { signal: world.signal })
	for (const f of ["pointerleave", "blur"])
		hit.addEventListener(f, () => (world.luxFace.hover = false), { signal: world.signal })
	asks.addEventListener(
		"click",
		e => {
			const button =
				e.target instanceof Element ? e.target.closest<HTMLElement>("[data-ask]") : null
			const k = button?.dataset.ask
			if (!button || !k) return
			for (const other of asks.children) other.removeAttribute("aria-current")
			world.luxFace.happy = 0.7
			if (k === "tour") {
				tour.start()
				return
			}
			if (k === "go") {
				close()
				world.portal("contact")
				return
			}
			world.byId("luxgo").hidden = k !== "reach"
			button.setAttribute("aria-current", "true")
			if (isLine(k)) void speak(k, true)
		},
		{ signal: world.signal }
	)
	world.byId("luxstop").addEventListener("click", quiet, { signal: world.signal })
	window.addEventListener(
		"keydown",
		e => {
			if (e.key !== "Escape") return
			if (tour.isOn()) tour.end()
			else if (on) quiet()
		},
		{ signal: world.signal }
	)
	world.every(220, () => {
		if (!on || document.hidden || tour.isOn()) return
		const k = where()
		if (k !== last) {
			last = k
			since = Date.now()
			if (!asks.hidden) close()
		} else if (isLine(k) && !said.has(k) && Date.now() - since > 650) void speak(k, false)
	})
	document.addEventListener(
		"visibilitychange",
		() => {
			if (document.hidden) stop()
		},
		{ signal: world.signal }
	)
	/* keep the button on the hologram and the words beside it */
	const follow = (time: number) => {
		world.frame(follow)
		let v = 0
		if (src && sound) {
			const { an, data } = sound
			an.getByteFrequencyData(data)
			for (let i = 2; i < 46; i++) v += data[i] ?? 0
			v = Math.min(1, v / 44 / 150)
		}
		world.luxFace.level += (v - world.luxFace.level) * 0.35
		world.luxFace.talk += ((src ? 1 : 0) - world.luxFace.talk) * 0.12
		world.luxFace.happy = Math.max(0, world.luxFace.happy - 0.009)
		const s = world.luxPos.show && world.seen
		const near = s && innerWidth > 900 && world.cur < 0.5
		const box = near &&
			panel.classList.contains("open") && {
				top: world.stage.getBoundingClientRect().top,
				h: panel.offsetHeight,
				w: panel.offsetWidth,
			}
		hit.style.visibility = s ? "visible" : "hidden"
		if (s) {
			const d = Math.max(56, world.luxPos.r * 2)
			hit.style.width = hit.style.height = `${d}px`
			hit.style.transform = `translate(${world.luxPos.x - d / 2}px,${world.luxPos.y - d / 2}px)`
		}
		const isGuiding = tour.isOn() && !s && !!world.drawLux
		face.hidden = !isGuiding
		if (isGuiding && world.drawLux) {
			faceBrush.clearRect(0, 0, face.width, face.height)
			faceBrush.drawImage(
				world.drawLux(world.still ? 1 : time / 1000),
				0,
				0,
				face.width,
				face.height
			)
		}
		panel.classList.toggle("away", tour.isOn() && !inRoom())
		panel.classList.toggle("near", near)
		panel.classList.toggle("low", s && innerWidth <= 900 && world.cur < 0.5)
		if (box) {
			const { top, h, w } = box
			panel.style.left = `${Math.min(innerWidth - w - 20, world.luxPos.x + world.luxPos.r * 0.9)}px`
			panel.style.top = `${Math.max(80, Math.min(innerHeight - h - 70, top + world.luxPos.y + world.luxPos.r * 0.75))}px`
		} else if (!near) panel.style.left = panel.style.top = ""
	}
	world.frame(follow)
}
