import { clamp, showToggle, type World } from "./world"

const SPOTIFY = "https://open.spotify.com"
const TRACK = "5TD9DWILo3k2FG7GmxyXML"
const BAR = (60 / 82) * 3

const fieldsOf = (value: unknown) =>
	typeof value === "object" && value !== null ? (value as Record<string, unknown>) : {}

/** Reads a message from Spotify's player. At the end of a track it reports the last position, not a pause. */
export function readPlayerMessage(data: unknown): "ready" | "playing" | "silent" | null {
	const { type, payload } = fieldsOf(data)
	if (type === "ready") return "ready"
	if (type !== "playback_update") return null
	const { isPaused, position, duration } = fieldsOf(payload)
	const hasEnded = Number(duration) > 0 && Number(position) >= Number(duration)
	return isPaused === false && !hasEnded ? "playing" : "silent"
}

/** The record plays in Spotify's own player. The disc turns only while that player does. */
export function createRecordPlayer(world: World) {
	const { deck, signal } = world
	const hit = world.byId("deck")
	const song = world.byId("song")
	const panel = world.byId("tv")
	const screen = panel.firstElementChild!
	let player: HTMLIFrameElement | null = null
	let isOpen = false
	let isReady = false
	let hasPlayed = false
	let startedAt = 0
	let lastBar = -1

	const spin = (isPlaying: boolean) => {
		if (deck.on === isPlaying) return
		deck.on = isPlaying
		startedAt = performance.now()
		lastBar = -1
	}
	const label = () => {
		const text = isOpen ? "Stop the record" : "Play The End Of The World by Sienna Spiro"
		showToggle(hit, isOpen, text)
		showToggle(song, isOpen, text)
		song.setAttribute("aria-busy", String(isOpen && !hasPlayed))
	}
	/** Spotify takes seconds to load, so this runs as soon as someone reaches for the record. */
	const prepare = () => {
		if (player) return
		player = document.createElement("iframe")
		player.src = `${SPOTIFY}/embed/track/${TRACK}?theme=0`
		player.title = "The End Of The World by Sienna Spiro, on Spotify"
		player.allow = "autoplay; encrypted-media; fullscreen"
		player.height = "80"
		panel.classList.add("waiting")
		panel.hidden = false
		screen.replaceChildren(player)
	}
	const play = () => {
		const asked = player
		const ask = () => asked?.contentWindow?.postMessage({ command: "play" }, SPOTIFY)
		ask()
		world.after(2000, () => {
			if (isOpen && !hasPlayed && player === asked) ask()
		})
	}
	const close = () => {
		player = null
		isOpen = isReady = hasPlayed = false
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

	// If Spotify ever stops answering, its own play button still works.
	window.addEventListener(
		"message",
		e => {
			if (!player || e.origin !== SPOTIFY || e.source !== player.contentWindow) return
			const message = readPlayerMessage(e.data)
			if (message === "ready") {
				isReady = true
				if (isOpen) play()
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
