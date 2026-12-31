import { clamp, mayPlaySound, showToggle, type World } from "./world"

const BAR = (60 / 82) * 3

type PlayerMessage = "ready" | "playing" | "silent" | null
type RecordInfo = {
	name: string
	link: string
	origin: string
	player: () => string
	play: unknown
	hello?: string[]
	/** Loads the first seconds without sound, so that the song can start at once. */
	warm?: { start: string[]; end: string[]; play: string[] }
	read: (data: unknown) => PlayerMessage
}

const fieldsOf = (value: unknown) =>
	typeof value === "object" && value !== null ? (value as Record<string, unknown>) : {}

/** Reads a message from Spotify's player. At the end of a track it reports the last position, not a pause. */
export function readPlayerMessage(data: unknown): PlayerMessage {
	const { type, payload } = fieldsOf(data)
	if (type === "ready") return "ready"
	if (type !== "playback_update") return null
	const { isPaused, position, duration } = fieldsOf(payload)
	const hasEnded = Number(duration) > 0 && Number(position) >= Number(duration)
	return isPaused === false && !hasEnded ? "playing" : "silent"
}

export function readVideoMessage(data: unknown): PlayerMessage {
	if (typeof data !== "string") return null
	let message: unknown
	try {
		message = JSON.parse(data)
	} catch {
		return null
	}
	const { event, info } = fieldsOf(message)
	if (event === "onReady") return "ready"
	if (event !== "onStateChange") return null
	if (info === 1) return "playing"
	return info === 0 || info === 2 ? "silent" : null
}

const youtube = (func: string, args: unknown[] = []) =>
	JSON.stringify({ event: "command", func, args, id: 1, channel: "widget" })

const OLD_RECORD: RecordInfo = {
	name: "The End Of The World by Sienna Spiro",
	link: "https://open.spotify.com/track/5TD9DWILo3k2FG7GmxyXML",
	origin: "https://open.spotify.com",
	player: () => "https://open.spotify.com/embed/track/5TD9DWILo3k2FG7GmxyXML?theme=0",
	play: { command: "play" },
	read: readPlayerMessage,
}

const NEW_RECORD: RecordInfo = {
	name: "Music All Over Her Body by Finn Askew",
	link: "https://www.youtube.com/watch?v=OUPpZjXDOzE",
	origin: "https://www.youtube-nocookie.com",
	player: () =>
		`https://www.youtube-nocookie.com/embed/OUPpZjXDOzE?enablejsapi=1&playsinline=1&rel=0&origin=${encodeURIComponent(location.origin)}`,
	play: youtube("playVideo"),
	hello: [
		JSON.stringify({ event: "listening", id: 1, channel: "widget" }),
		youtube("addEventListener", ["onReady"]),
		youtube("addEventListener", ["onStateChange"]),
	],
	warm: {
		start: [youtube("mute"), youtube("playVideo")],
		end: [youtube("pauseVideo"), youtube("seekTo", [0, true]), youtube("unMute")],
		play: [youtube("unMute"), youtube("seekTo", [0, true])],
	},
	read: readVideoMessage,
}

/** The record plays in Spotify's or YouTube's own player. The disc turns only while that player does. */
export function createRecordPlayer(world: World) {
	const { deck, signal } = world
	const hit = world.byId<HTMLAnchorElement>("deck")
	const song = world.byId("song")
	const panel = world.byId("tv")
	const screen = panel.firstElementChild!
	let player: HTMLIFrameElement | null = null
	let record = world.newYear.reborn ? NEW_RECORD : OLD_RECORD
	let isOpen = false
	let isReady = false
	let hasPlayed = false
	let isWarming = false
	let isMuted = false
	let startedAt = 0
	let lastBar = -1

	const spin = (isPlaying: boolean) => {
		if (deck.on === isPlaying) return
		deck.on = isPlaying
		startedAt = performance.now()
		lastBar = -1
	}
	const label = () => {
		const text = isOpen ? "Stop the record" : `Play ${record.name}`
		hit.href = record.link
		showToggle(hit, isOpen, text)
		showToggle(song, isOpen, text)
		song.setAttribute("aria-busy", String(isOpen && !hasPlayed))
	}
	/** Spotify takes seconds to load, so this runs as soon as someone reaches for the record. */
	const prepare = () => {
		if (player) return
		const made = document.createElement("iframe")
		player = made
		const { hello, origin } = record
		if (hello) {
			made.className = "video"
			made.referrerPolicy = "strict-origin-when-cross-origin"
			made.addEventListener("load", () => {
				for (const line of hello) made.contentWindow?.postMessage(line, origin)
			})
		}
		player.src = record.player()
		player.title = record.name
		player.allow = "autoplay; encrypted-media; fullscreen"
		player.height = "80"
		panel.classList.add("waiting")
		panel.hidden = false
		screen.replaceChildren(player)
	}
	const send = (lines: string[]) => {
		for (const line of lines) player?.contentWindow?.postMessage(line, record.origin)
	}
	const play = () => {
		if (isWarming && record.warm) send(record.warm.play)
		isWarming = false
		if (record.warm && !mayPlaySound()) {
			isMuted = true
			send(record.warm.start)
			return
		}
		const asked = player
		const ask = () => asked?.contentWindow?.postMessage(record.play, record.origin)
		ask()
		world.after(2000, () => {
			if (isOpen && !hasPlayed && player === asked) ask()
		})
	}
	const close = () => {
		player = null
		isOpen = isReady = hasPlayed = isWarming = isMuted = false
		screen.replaceChildren()
		panel.hidden = true
		world.holdMusic(false)
		spin(false)
		label()
	}
	const open = () => {
		isOpen = true
		prepare()
		panel.classList.remove("waiting")
		world.holdMusic(true)
		label()
		if (isReady) play()
	}

	world.changeRecord = () => {
		if (record === NEW_RECORD) return
		close()
		record = NEW_RECORD
		label()
		prepare()
	}
	world.playRecord = () => {
		world.changeRecord()
		if (!isOpen) open()
		if (!mayPlaySound()) return
		for (let step = 0; step <= 16; step++)
			world.after(1 + step * 220, () => send([youtube("setVolume", [30 + step * 4.375])]))
	}
	// Without an earlier click the song starts muted, and the next click or key turns the sound on.
	for (const gesture of ["pointerup", "keyup"])
		window.addEventListener(
			gesture,
			() => {
				if (!isOpen || !isMuted || !mayPlaySound() || !record.warm) return
				isMuted = false
				send(record.warm.play)
				play()
			},
			{ signal }
		)

	// If a player ever stops answering, its own play button still works.
	window.addEventListener(
		"message",
		e => {
			if (!player || e.origin !== record.origin || e.source !== player.contentWindow) return
			const message = record.read(e.data)
			if (message === "ready") {
				isReady = true
				if (isOpen) play()
				else if (record.warm && mayPlaySound()) {
					isWarming = true
					send(record.warm.start)
				}
			} else if (!isOpen) {
				if (isWarming && message === "playing" && record.warm) {
					isWarming = false
					send(record.warm.end)
				}
			} else if (message) {
				spin(message === "playing")
				if (message === "playing" && !hasPlayed) {
					hasPlayed = true
					label()
				}
			}
		},
		{ signal }
	)
	for (const reach of [hit, world.byId("foot")]) {
		reach.addEventListener("pointerenter", prepare, { signal })
		reach.addEventListener("focusin", prepare, { signal })
	}
	hit.addEventListener(
		"click",
		e => {
			if (e.metaKey || e.ctrlKey || e.shiftKey) return
			e.preventDefault()
			if (isOpen) close()
			else open()
		},
		{ signal }
	)
	song.addEventListener("click", () => hit.click(), { signal })
	world.byId("tvoff").addEventListener(
		"click",
		() => {
			close()
			song.focus({ preventScroll: true })
		},
		{ signal }
	)
	world.stopRecord = close
	world.onEnd(close)

	const follow = () => {
		world.frame(follow)
		const isShown = deck.show && world.seen
		hit.style.visibility = isShown ? "visible" : "hidden"
		if (isShown) {
			const size = Math.max(44, deck.r * 2.3)
			hit.style.width = hit.style.height = `${size}px`
			hit.style.transform = `translate(${deck.x - size / 2}px,${deck.y - size / 2}px)`
		}
		const seconds = deck.on ? (performance.now() - startedAt) / 1000 : 0
		const bar = Math.floor(seconds / BAR)
		deck.mood += ((deck.on ? clamp(seconds / 25, 0.3, 1) : 0) - deck.mood) * 0.02
		if (seconds && bar !== lastBar) {
			lastBar = bar
			deck.beat = 0.7
		}
		deck.beat *= 0.965
	}
	label()
	follow()
}
