import { loadAsset } from "@/core/lib/static-asset"

import { asset, isFestive, type World } from "./world"

const LINES: Record<string, string> = {
	ny: "Happy New Year! I'm Lux, Sean's assistant. Ask me something, or scroll down and I'll show you around.",
	hi: "Hi! I'm Lux, Sean's assistant. Ask me something, or scroll down and I'll show you around.",
	c1: "Sean builds AI for real work. Chatbots and assistants that answer from your own documents, and get tested before people use them.",
	c2: "He designs systems for government and business, with approvals, access control, and a record of every step.",
	c3: "He leads project teams, and trains interns on real project work.",
	c4: "He builds web and mobile apps around how people really work. When the internet drops, they can keep going, and sync later.",
	work: "Here are four projects. Each one shows the need, what the team built, and the result.",
	how: "This is Sean's rule. When a mistake keeps coming back, turn it into a check, so it gets caught next time.",
	do: "These are the tools Sean uses. The ones closest to the logo are his strongest.",
	exp: "Here is where Sean has worked, led, and studied.",
	about: "Sean started with freelance projects in 2021. Today, he leads and trains teams.",
	who: "Sean Jethro Palacay is a technical lead and full-stack engineer based in Metro Manila. He builds AI apps and business systems, and he also trains interns.",
	built:
		"Sean built RAG Factory, for AI chatbots that answer from documents, and QSign, for electronic signatures. He also worked on an e-invoicing app and a government procurement system.",
	reach: "The best way to reach Sean is by email. I can take you to his contact details.",
	again: "Yes? What would you like to know?",
	contact: "Want to work with Sean? Send him an email. Thanks for visiting.",
	people:
		"Sean also trains students and presents to the people who use his systems. These are some of those moments.",
}

/** Lux, the hologram in the room. Recorded lines, spoken only after a click. */
export function createHologram(world: World) {
	const hit = world.byId("luxhit"),
		panel = world.byId("luxpanel"),
		say = world.byId("luxsay"),
		asks = world.byId("luxasks"),
		fest = isFestive(new Date())
	let sound: { ac: AudioContext; an: AnalyserNode; data: Uint8Array<ArrayBuffer> } | null = null,
		on = false,
		src: AudioBufferSourceNode | null = null,
		cancelHide = () => {},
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
		world.duck(1)
	}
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
	async function speak(k: string, ask: boolean, wait = 0) {
		stop()
		const me = turn,
			id = k === "hi" && fest ? "ny" : k
		said.add(k)
		if (wait) {
			const t0 = Date.now()
			while (world.luxFace.up < 0.97 && Date.now() - t0 < 4000) await world.wait(60)
		}
		if (!on || me !== turn || !sound) return
		const { ac, an } = sound,
			line = LINES[id] ?? ""
		open(line, ask ? 0 : 9000, ask)
		let buffer: AudioBuffer
		try {
			buffer = bufs[id] ??= await ac.decodeAudioData(
				await loadAsset(asset(`voice/${id}.mp3`), world.signal)
			)
		} catch {
			return
		}
		if (!on || me !== turn) return
		world.duck(0.28)
		src = ac.createBufferSource()
		src.buffer = buffer
		src.connect(an)
		src.start(ac.currentTime + 0.05)
		if (!ask) open(line, buffer.duration * 1000 + 1600, false)
		src.onended = () => {
			src = null
			world.duck(1)
		}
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
			hit.setAttribute("aria-label", "Talk to Lux, Sean’s assistant")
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
			const k = e.target instanceof HTMLElement ? e.target.dataset.ask : undefined
			if (!k) return
			world.luxFace.happy = 0.7
			if (k === "go") {
				close()
				world.portal("contact")
				return
			}
			world.byId("luxgo").hidden = k !== "reach"
			void speak(k, true)
		},
		{ signal: world.signal }
	)
	world.byId("luxstop").addEventListener("click", quiet, { signal: world.signal })
	window.addEventListener(
		"keydown",
		e => {
			if (e.key === "Escape" && on) quiet()
		},
		{ signal: world.signal }
	)
	world.every(220, () => {
		if (!on || document.hidden) return
		const k = where()
		if (k !== last) {
			last = k
			since = Date.now()
			if (!asks.hidden) close()
		} else if (k && !said.has(k) && Date.now() - since > 650) void speak(k, false)
	})
	document.addEventListener(
		"visibilitychange",
		() => {
			if (document.hidden) stop()
		},
		{ signal: world.signal }
	)
	/* keep the button on the hologram and the words beside it */
	const follow = () => {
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
		hit.style.visibility = s ? "visible" : "hidden"
		if (s) {
			const d = Math.max(56, world.luxPos.r * 2)
			hit.style.width = hit.style.height = `${d}px`
			hit.style.transform = `translate(${world.luxPos.x - d / 2}px,${world.luxPos.y - d / 2}px)`
		}
		const near = s && innerWidth > 900 && world.cur < 0.5
		panel.classList.toggle("near", near)
		panel.classList.toggle("low", s && innerWidth <= 900 && world.cur < 0.5)
		if (near) {
			const r = world.stage.getBoundingClientRect(),
				h = panel.offsetHeight,
				w = panel.offsetWidth
			panel.style.left = `${Math.min(innerWidth - w - 20, world.luxPos.x + world.luxPos.r * 0.9)}px`
			panel.style.top = `${Math.max(80, Math.min(innerHeight - h - 70, r.top + world.luxPos.y + world.luxPos.r * 0.75))}px`
		} else panel.style.left = panel.style.top = ""
	}
	world.frame(follow)
}
