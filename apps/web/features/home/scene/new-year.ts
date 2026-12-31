import { celebrate } from "./celebrate"
import { scoreImpact } from "./impact-sounds"
import { mayPlaySound, type World } from "./world"

const LAST_SECONDS = 10
const WHITE_IN = 500
/** The song needs a head start, so that it plays at midnight. */
const LOAD_SONG = 15
const SONG_DELAY = 120
const ASK_FOR_SOUND = 10 * 60

const two = (n: number) => String(n).padStart(2, "0")

export function clockText(seconds: number) {
	const s = Math.max(0, Math.ceil(seconds))
	return `${two(Math.floor(s / 3600))}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`
}

export function createNewYear(world: World) {
	const { root, newYear, wait } = world
	const count = world.byId("count")
	const last = world.byId("last")
	const dawn = world.byId("dawn")
	const greeting = world.byId("greeting")
	const party = world.byId<HTMLCanvasElement>("party")
	const sound = world.byId<HTMLButtonElement>("sound")
	let shown = ""
	let isOver = false
	let isSongReady = false

	let blast: AudioContext | null = null
	const quiet = () => {
		if (!blast) return
		if (blast.state !== "closed") void blast.close()
		blast = null
		world.duck(1)
	}
	const startSounds = (lead: number) => {
		if (blast || !world.seen || !world.wantsMusic() || !mayPlaySound()) return
		blast = new AudioContext()
		void blast.resume()
		world.duck(0.25)
		world.after(scoreImpact(blast, lead) * 1000 + 500, quiet)
	}
	world.onEnd(quiet)
	document.addEventListener(
		"visibilitychange",
		() => {
			if (document.hidden) quiet()
		},
		{ signal: world.signal }
	)

	const askForSound = () => {
		const left = (newYear.at - Date.now()) / 1000
		const isSoon = left < ASK_FOR_SOUND && left > -60 && world.seen
		sound.hidden = !isSoon || (mayPlaySound() && world.wantsMusic())
	}
	sound.addEventListener(
		"click",
		() => {
			world.turnMusicOn()
			if (isOver) world.playRecord()
			askForSound()
		},
		{ signal: world.signal }
	)

	const settle = () => {
		newYear.reborn = true
		root.classList.remove("final")
		root.classList.add("reborn")
		count.textContent = "Happy New Year 2027"
		last.textContent = ""
		world.changeRecord()
		world.rebirth()
	}

	const collide = async () => {
		if (!world.seen) return settle()
		dawn.classList.add("white")
		await wait(WHITE_IN - SONG_DELAY)
		if (world.wantsMusic()) world.playRecord()
		await wait(SONG_DELAY + 250)
		settle()
		greeting.textContent = "Happy New Year 2027"
		dawn.classList.add("party")
		await celebrate(world, party)
		dawn.classList.remove("white")
		await wait(3000)
		dawn.classList.remove("party")
		greeting.textContent = ""
	}

	const showSecond = (seconds: number) => {
		if (seconds < LOAD_SONG && !isSongReady && world.wantsMusic() && !world.deck.on) {
			isSongReady = true
			world.changeRecord()
		}
		const isFinal = seconds <= LAST_SECONDS
		const text = isFinal ? String(Math.max(1, Math.ceil(seconds))) : clockText(seconds)
		if (text === shown) return
		shown = text
		count.textContent = `2027 in ${clockText(seconds)}`
		if (!isFinal) return
		root.classList.add("final")
		last.textContent = text
		if (world.still) return
		last.animate(
			[
				{ transform: "scale(1.35)", opacity: 0 },
				{ transform: "scale(1)", opacity: 1, offset: 0.22 },
				{ transform: "scale(.94)", opacity: 0.25 },
			],
			{ duration: 1000, easing: "cubic-bezier(0.23, 1, 0.32, 1)", fill: "forwards" }
		)
	}

	if (newYear.reborn) return settle()
	const tick = () => {
		askForSound()
		if (isOver || document.hidden) return
		const left = newYear.at - Date.now()
		const lead = (left - WHITE_IN) / 1000
		if (lead > 0 && lead <= LAST_SECONDS) startSounds(lead)
		if (left > WHITE_IN) return showSecond(left / 1000)
		isOver = true
		void collide()
	}
	tick()
	world.every(100, tick)
}
