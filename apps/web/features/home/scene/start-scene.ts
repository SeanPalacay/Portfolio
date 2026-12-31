import { logger } from "@/core/lib/logger"
import { loadGzippedAsset } from "@/core/lib/static-asset"
import { type Lifetime } from "@/core/lib/timing/lifetime"

import { createDrawings, trainAt } from "./drawings"
import { createHologram } from "./hologram"
import { createKeySounds } from "./key-sounds"
import { createMenu } from "./menu"
import { createMusic } from "./music"
import { createNewYear } from "./new-year"
import { createPortal } from "./portal"
import { createRecordPlayer } from "./record-player"
import { createSearch } from "./search"
import { createClock, skyAt } from "./sky-time"
import { createSkies } from "./stars"
import { asset, clamp, createWorld, ease, LAST_STOP, ROOM, showToggle } from "./world"

type Room = { size: () => void; render: (t: number, time: number) => void }

/** Brings the home page to life. Everything it starts stops with `lifetime`. */
export async function startScene(root: HTMLElement, lifetime: Lifetime) {
	const world = createWorld(root, lifetime)
	const { signal, stage, bar, zoom } = world
	let room: Room | null = null
	let isRunning = false
	let wasCity = false
	let wasFilm = false
	let wasDay = false
	const clock = createClock(location.search)
	let drawnLight = -1
	let lastBeat = 0
	let lastTick = 0
	let lastDraw = 0
	let drawnAt = -1

	const target = () => {
		if (world.still) return 0
		const max = world.trip.offsetHeight - innerHeight
		const x = clamp(-world.trip.getBoundingClientRect().top / max, 0, 0.99999) * (LAST_STOP + 0.25)
		const stop = Math.min(LAST_STOP, Math.floor(x))
		return stop >= LAST_STOP ? LAST_STOP : stop + ease(clamp((x - stop - 0.1) / 0.86))
	}

	await world.nextFrame()
	const drawings = createDrawings(world)

	const showDrawings = (time: number) => {
		const { cur } = world
		const isCity = cur > ROOM + 0.6 && cur < ROOM + 1.5
		if (isCity && !wasCity && trainAt(world, time) > 0.98) world.trainStart = time
		wasCity = isCity
		const isFilm = cur > ROOM + 2.55
		if (isFilm && !wasFilm) world.filmStart = time
		wasFilm = isFilm
		const beat =
			cur > ROOM + 0.2
				? Math.floor(time / (world.isLight ? 250 : 24))
				: cur < ROOM + 0.75
					? Math.floor(time / 60)
					: 0
		if (cur !== world.zt || beat !== lastBeat) {
			lastBeat = beat
			drawings.paint(zoom, cur - ROOM, time)
		}
		if (world.zt === -1) {
			zoom.classList.add("up")
			world.canvas.style.visibility = "hidden"
		}
		world.zt = cur
	}

	/** In light mode the room is redrawn when it changed, or a few times a second while Lux is up. */
	const needsRoom = (time: number) =>
		!world.isLight ||
		world.cur !== drawnAt ||
		world.drawn === "" ||
		((world.luxFace.on || world.deck.on) && time - lastDraw > 250)

	const tick = (time: number) => {
		if (!world.seen || document.hidden || !room) {
			isRunning = false
			return
		}
		world.frame(tick)
		world.sky = skyAt(clock())
		if (world.isLight && Math.abs(world.sky.light - drawnLight) > 0.04) {
			drawnLight = world.sky.light
			world.drawn = ""
		}
		const to = target()
		const frames = Math.min(15, (time - lastTick) / (1000 / 60))
		lastTick = time
		world.cur += (to - world.cur) * (1 - 0.89 ** frames)
		if (Math.abs(to - world.cur) < 0.0004) world.cur = to
		world.px += (world.mx - world.px) * (1 - 0.95 ** frames)
		world.py += (world.my - world.py) * (1 - 0.95 ** frames)
		if (world.cur < ROOM) {
			if (needsRoom(time)) {
				room.render(world.cur, time)
				drawnAt = world.cur
				lastDraw = time
			}
			if (zoom.classList.contains("up")) {
				zoom.classList.remove("up")
				world.canvas.style.visibility = ""
				world.zt = -1
			}
		} else {
			showDrawings(time)
		}
		bar.style.transform = `scaleX(${world.cur / LAST_STOP})`
		const isDay = world.newYear.reborn && world.sky.light > 0.5 && (world.still || world.cur < 0.5)
		if (isDay !== wasDay) root.classList.toggle("day", isDay)
		wasDay = isDay
		const stop = Math.round(world.cur)
		const caption = stop < 2 ? stop : stop === 2 ? 1 : stop - 1
		if (caption !== world.shown) {
			world.shown = caption
			stage.classList.toggle("deep", caption === 4)
			if (!world.still) world.caps.forEach((li, i) => li.classList.toggle("on", i === caption))
		}
	}

	const wake = () => {
		if (!room || isRunning || !world.seen || document.hidden) return
		isRunning = true
		world.frame(tick)
	}

	const applyMotion = () => {
		root.classList.toggle("still", world.still)
		root.querySelectorAll<HTMLImageElement>("img[data-still]").forEach(img => {
			img.dataset.move ??= img.getAttribute("src") ?? ""
			const src = (world.still ? img.dataset.still : img.dataset.move) ?? ""
			if (img.getAttribute("src") !== src) img.src = src
		})
		showToggle(world.hint, !world.still, world.still ? "Turn motion on" : "Turn motion off")
		world.shown = -2
		drawnAt = -1
		world.mx = world.my = 0
		world.cur = target()
		room?.size()
		wake()
	}

	const fail = (error: unknown) => {
		if (signal.aborted) return
		logger.error("The 3D room did not open", error)
		root.classList.add("bad")
		bar.style.transform = "scaleX(0)"
	}

	const openRoom = async () => {
		const geometry = loadGzippedAsset(asset("room-3.bin.gz"), signal)
		geometry.catch(() => {})
		const { createRoom } = await import("./room")
		await world.nextFrame()
		if (signal.aborted) return
		const made = await createRoom(world, {
			geometry,
			drawings,
			onReady: () => {
				room = made
				drawnAt = 0
				wake()
				world.after(1200, drawings.prepare)
			},
			onFail: fail,
		})
	}

	root.classList.toggle("light", world.isLight)
	const observer = new IntersectionObserver(([entry]) => {
		world.seen = entry?.isIntersecting ?? false
		wake()
	})
	observer.observe(stage)
	world.onEnd(() => observer.disconnect())
	document.addEventListener("visibilitychange", wake, { signal })
	window.addEventListener(
		"pointermove",
		e => {
			if (e.pointerType !== "mouse" || world.still || world.isLight) return
			world.mx = (e.clientX / innerWidth) * 2 - 1
			world.my = (e.clientY / innerHeight) * 2 - 1
		},
		{ passive: true, signal }
	)
	matchMedia("(prefers-reduced-motion: reduce)").addEventListener(
		"change",
		({ matches }) => {
			world.still = matches
			applyMotion()
		},
		{ signal }
	)
	world.hint.addEventListener(
		"click",
		() => {
			world.still = !world.still
			scrollTo({ top: 0, behavior: "instant" })
			applyMotion()
		},
		{ signal }
	)
	window.addEventListener(
		"resize",
		() => {
			room?.size()
			drawnAt = -1
		},
		{ signal }
	)

	applyMotion()
	openRoom().catch(fail)

	const parts = [
		createNewYear,
		createMenu,
		createSearch,
		createPortal,
		createHologram,
		createRecordPlayer,
		createKeySounds,
		createMusic,
		createSkies,
	]
	for (const create of parts) {
		await world.nextFrame()
		create(world)
	}
}
