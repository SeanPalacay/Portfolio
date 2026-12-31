import { loadAsset } from "@/core/lib/static-asset"

import { asset, showToggle, type World } from "./world"

type Layer = "room" | "beat" | "sky"

const STORAGE_KEY = "plx-music"

/** Closing twice is an error, and leaving the page can race with loading. */
function shut(ac: AudioContext | undefined) {
	if (ac && ac.state !== "closed") void ac.close()
}

/** The music is on unless this visitor turned it off before. */
function wasLeftOn() {
	try {
		return localStorage.getItem(STORAGE_KEY) !== "off"
	} catch {
		return true
	}
}

function remember(on: boolean) {
	try {
		localStorage.setItem(STORAGE_KEY, on ? "on" : "off")
	} catch {
		// Blocked storage: the choice lasts for this visit only.
	}
}

/** Three layers that loop together: piano in the room, then the beat, then strings, harp and small gongs. */
export function createMusic(world: World) {
	let desk: {
			ac: AudioContext
			out: GainNode
			tone: BiquadFilterNode
			far: BiquadFilterNode
		} | null = null,
		on = wasLeftOn(),
		busy = false,
		held = false,
		dk = 1,
		t0 = 0,
		near = true
	const LEN = 3342316 / 44100,
		PAD = 0.25,
		sb = world.byId("snd"),
		away = world.byId("sndoff"),
		lay: Partial<Record<Layer, AudioParam>> = {}
	world.wantsMusic = () => on
	world.turnMusicOn = () => {
		on = true
		remember(on)
		void begin()
		level()
	}
	world.duck = v => {
		dk = v
		level()
	}
	const gain = (ac: AudioContext, v: number) => {
			const n = ac.createGain()
			n.gain.value = v
			return n
		},
		ramp = (x: number, a: number, b: number) => {
			const k = Math.min(1, Math.max(0, (x - a) / (b - a)))
			return k * k * (3 - 2 * k)
		}
	const isWaiting = () => on && !desk && !busy && !held
	const say = () => {
		const isPlaying = on && !held
		showToggle(
			sb,
			isPlaying,
			isWaiting()
				? "Play the music, or click anywhere to start it"
				: isPlaying
					? "Turn music off"
					: "Play the music"
		)
		sb.setAttribute("aria-busy", String(busy && isPlaying))
		away.hidden = !isPlaying || near
	}
	async function layer(ac: AudioContext, tone: AudioNode, n: Layer) {
		const b = await loadAsset(asset(`music-${n}-1.mp3`), world.signal),
			buf = await ac.decodeAudioData(b),
			s = ac.createBufferSource(),
			g = gain(ac, 0)
		s.buffer = buf
		s.loop = true
		s.loopStart = PAD
		s.loopEnd = PAD + LEN
		s.connect(g)
		g.connect(tone)
		if (!t0) {
			t0 = ac.currentTime + 0.06
			s.start(t0, PAD)
		} else {
			const at = ac.currentTime + 0.06
			s.start(at, PAD + ((at - t0) % LEN))
		}
		lay[n] = g.gain
	}
	async function start() {
		const ac = new AudioContext(),
			out = gain(ac, 0),
			tone = ac.createBiquadFilter(),
			far = ac.createBiquadFilter()
		desk = { ac, out, tone, far }
		world.onEnd(() => shut(ac))
		tone.type = "lowpass"
		tone.frequency.value = 500
		tone.Q.value = 0.4
		tone.connect(out)
		far.type = "lowpass"
		far.frequency.value = 700
		far.connect(out)
		const lim = ac.createDynamicsCompressor()
		lim.threshold.value = -5
		lim.ratio.value = 12
		lim.attack.value = 0.004
		out.connect(lim)
		lim.connect(ac.destination)
		await layer(ac, tone, "room")
		mix()
		layer(ac, tone, "beat").then(mix, () => {})
		layer(ac, tone, "sky").then(mix, () => {})
	}
	function mix() {
		if (!desk) return
		const { ac, tone } = desk,
			now = ac.currentTime,
			z = near ? world.cur : 9,
			v: Record<Layer, number> = {
				room: 1.35 - 0.47 * ramp(z, 0.3, 1.6),
				beat: near ? 0.95 * ramp(z, 0.2, 1) : 0.5,
				sky: near ? 0.3 + 0.75 * ramp(z, 0.9, 2.2) : 0.75,
			}
		for (const n of ["room", "beat", "sky"] as const) lay[n]?.setTargetAtTime(v[n], now, 0.7)
		tone.frequency.setTargetAtTime(
			on ? (near ? 7000 + 11000 * ramp(z, 0.1, 0.8) : 9000) : 500,
			now,
			on ? 0.9 : 0.2
		)
	}
	world.pop = (v, pan) => {
		if (!on || held || !desk || world.cur > 0.6) return
		const { ac, far } = desk,
			t = ac.currentTime + 0.3,
			p = ac.createStereoPanner()
		p.pan.value = pan * 0.6
		p.connect(far)
		const o = ac.createOscillator(),
			g = gain(ac, 0)
		o.frequency.setValueAtTime(58, t)
		o.frequency.exponentialRampToValueAtTime(27, t + 1.6)
		g.gain.setValueAtTime(0.0001, t)
		g.gain.linearRampToValueAtTime(0.2 * v, t + 0.12)
		g.gain.exponentialRampToValueAtTime(0.001, t + 2.2)
		o.connect(g)
		g.connect(p)
		o.start(t)
		o.stop(t + 2.3)
	}
	function level() {
		if (!desk) return
		const { ac, out } = desk,
			want = on && !held && !document.hidden
		out.gain.cancelScheduledValues(ac.currentTime)
		out.gain.setTargetAtTime(
			want ? (near ? 1 : 0.55) * dk : 0,
			ac.currentTime,
			want ? (dk < 1 ? 0.18 : 0.7) : 0.22
		)
		mix()
		say()
	}
	const stopDesk = () => {
		shut(desk?.ac)
		desk = null
	}
	const awake = () => void desk?.ac.resume()
	async function begin() {
		if (!on || desk || busy) return
		busy = true
		say()
		try {
			await start()
		} catch {
			on = false
			stopDesk()
			t0 = 0
		}
		busy = false
		if (world.signal.aborted) return
		awake()
		say()
		level()
	}
	const press = () => {
		if (held) {
			on = true
			world.stopRecord()
		} else if (!isWaiting()) {
			on = !on
		}
		remember(on)
		void begin()
		say()
		level()
	}
	/** The record and the background music take turns. */
	world.holdMusic = v => {
		held = v
		say()
		level()
	}
	sb.addEventListener("click", press, { signal: world.signal })
	away.addEventListener("click", press, { signal: world.signal })

	// Browsers keep a page silent until the visitor does something, so the music waits for that.
	const greet = (e: Event) => {
		const isOnButton = e.target instanceof Element && e.target.closest("#snd, #sndoff")
		if (!isOnButton && navigator.userActivation?.isActive !== false) void begin()
	}
	for (const gesture of ["pointerdown", "pointerup", "keydown"]) {
		window.addEventListener(gesture, greet, { capture: true, signal: world.signal })
	}
	// Some browsers allow sound at once on a site someone visits often.
	if (on) {
		const listen = async () => {
			await new Audio(asset("silence.wav")).play()
			if (world.signal.aborted || !isWaiting()) return
			const probe = new AudioContext()
			world.onEnd(() => shut(probe))
			await world.wait(400)
			if (probe.state === "running") void begin()
			shut(probe)
		}
		listen().catch(() => {})
		world.after(2500, () => {
			if (isWaiting()) loadAsset(asset("music-room-1.mp3"), world.signal).catch(() => {})
		})
	}
	say()
	world.every(200, () => {
		if (!on) return
		const n = world.trip.getBoundingClientRect().bottom > 80
		if (n !== near) {
			near = n
			level()
		} else if (n) mix()
	})
	document.addEventListener("visibilitychange", level, { signal: world.signal })
}
