import { clamp, ease, mix, type World } from "./world"

const TAU = Math.PI * 2
const ROLL_AT = 1.1
const OPEN_AT = 3.4
const ZOOM_AT = 4.7
const ZOOM_FOR = 1.9
const SPARKS = 84

/** One digit is this wide, in font sizes. The zero is drawn here, so its middle can be a window. */
const CELL = 0.63
const ZERO = { width: 0.4, height: 0.535, line: 0.19 }

const COLORS = ["#f0632f", "#e9a91f", "#1fa59b", "#3f6be0", "#e0479a"]

const BURSTS = [
	[0, 0.5, 0.5, 1.7],
	[ROLL_AT + 0.25, 0.79, 0.45, 1],
	[1.75, 0.16, 0.24, 0.9],
	[2.1, 0.85, 0.2, 1.1],
	[2.5, 0.3, 0.84, 0.8],
	[2.85, 0.68, 0.86, 1],
	[3.2, 0.1, 0.62, 0.9],
	[3.55, 0.5, 0.14, 1.2],
	[3.95, 0.92, 0.68, 0.9],
	[4.3, 0.24, 0.2, 1],
] as const

const outCubic = (x: number) => 1 - (1 - clamp(x)) ** 3
const outBack = (x: number) => {
	const u = clamp(x) - 1
	return 1 + 2.4 * u ** 3 + 1.4 * u ** 2
}

function drawBurst(
	q: CanvasRenderingContext2D,
	age: number,
	size: number,
	seed: number,
	ink: string
) {
	const life = 1.9
	if (age < 0 || age > life) return
	const along = (t: number) => (1 - Math.exp(-3.1 * t)) * size
	const fade = 1 - age / life
	q.lineCap = "round"
	for (let ring = 0; ring < 3; ring++) {
		q.beginPath()
		for (let i = ring; i < SPARKS; i += 3) {
			const wild = Math.sin((i + seed) * 91.7) * 43758.5453
			const angle = (i / SPARKS) * TAU + seed
			const reach = (0.45 + (wild - Math.floor(wild)) * 0.55) * [1, 0.72, 0.5][ring]!
			const drop = (t: number) => t * t * size * 0.09
			for (const [t, isStart] of [
				[Math.max(0, age - 0.13), true],
				[age, false],
			] as const) {
				const x = Math.cos(angle) * along(t) * reach
				const y = Math.sin(angle) * along(t) * reach + drop(t)
				if (isStart) q.moveTo(x, y)
				else q.lineTo(x + 0.1, y)
			}
		}
		q.strokeStyle = ink
		q.globalAlpha = fade * [1, 0.7, 0.45][ring]!
		q.lineWidth = Math.max(1, size * 0.011) * (0.4 + fade * 0.6)
		q.stroke()
	}
	q.globalAlpha = 1
}

export async function celebrate(world: World, canvas: HTMLCanvasElement) {
	const q = canvas.getContext("2d")!
	const family = getComputedStyle(world.root).fontFamily
	const { still } = world
	const colors = getComputedStyle(canvas)
	const ink = colors.color
	await Promise.race([document.fonts.load(`800 100px ${family}`), world.wait(300)])

	const draw = (t: number) => {
		const W = innerWidth
		const H = innerHeight
		const d = Math.min(devicePixelRatio || 1, 2, 2400 / Math.max(W, H))
		if (canvas.width !== Math.round(W * d) || canvas.height !== Math.round(H * d)) {
			canvas.width = Math.round(W * d)
			canvas.height = Math.round(H * d)
		}
		const em = Math.min((W * 0.92) / (CELL * 4), H * 0.62)
		const middle = H * 0.53
		const zeroX = W / 2 - CELL * em * 0.5
		const zoom = still ? 0 : clamp((t - ZOOM_AT) / ZOOM_FOR)
		const near = zoom ** 2.2
		const inner = (ZERO.width - ZERO.line) * em
		const scale = Math.exp(near * Math.log((Math.hypot(W, H) * 1.7) / inner))
		const centre = ease(clamp(zoom * 1.6))

		q.setTransform(d, 0, 0, d, 0, 0)
		q.globalCompositeOperation = "source-over"
		q.fillStyle = "#fff"
		q.fillRect(0, 0, W, H)
		if (!still)
			for (const [i, [at, x, y, size]] of BURSTS.entries()) {
				q.save()
				q.translate(x * W, y * H)
				drawBurst(q, t - at, size * Math.min(W, H) * 0.42, i + 1, COLORS[i % COLORS.length]!)
				q.restore()
			}
		if (!still && t < 1.4) {
			q.strokeStyle = ink
			q.lineWidth = 26 * (1 - t / 1.4) ** 2
			q.beginPath()
			q.arc(W / 2, H / 2, outCubic(t / 1.4) * Math.hypot(W, H) * 0.6, 0, TAU)
			q.stroke()
		}

		q.translate(mix(zeroX, W / 2, centre), mix(middle, H / 2, centre))
		q.scale(scale, scale)
		q.translate(-zeroX, -middle)

		q.fillStyle = ink
		q.textAlign = "center"
		q.textBaseline = "alphabetic"
		const line = "Happy New Year"
		const small = Math.min(W * 0.105, em * 0.24)
		q.font = `800 ${small}px ${family}`
		q.letterSpacing = `${-0.02 * small}px`
		const top = middle - em * 0.36 - small * 0.55
		q.textAlign = "left"
		const width = q.measureText(line).width
		for (let i = 0; i < line.length; i++) {
			const up = still ? 1 : outCubic((t - 1.55 - i * 0.045) / 0.6)
			if (up === 0) continue
			q.save()
			q.beginPath()
			q.rect(0, top - small, W, small * 1.25)
			q.clip()
			q.fillText(
				line[i]!,
				W / 2 - width / 2 + q.measureText(line.slice(0, i)).width,
				top + (1 - up) * small * 1.2
			)
			q.restore()
		}

		q.textAlign = "center"
		q.letterSpacing = "0px"
		q.font = `800 ${em}px ${family}`
		const base = middle + em * 0.355
		const cell = (i: number) => W / 2 + (i - 1.5) * CELL * em
		const enter = (i: number) => (still ? 1 : outBack((t - 0.12 - i * 0.07) / 0.55))
		for (const i of [0, 1, 2]) {
			const k = enter(i)
			if (k <= 0) continue
			q.save()
			q.translate(cell(i), middle)
			q.scale(k, k)
			if (i === 1) {
				q.lineWidth = ZERO.line * em
				q.strokeStyle = ink
				const w = ZERO.width * em
				const h = ZERO.height * em
				q.beginPath()
				q.roundRect(-w / 2, -h / 2, w, h, w / 2)
				q.stroke()
			} else {
				q.fillText("2", 0, base - middle)
			}
			q.restore()
		}
		const last = enter(3)
		if (last > 0) {
			const roll = still ? 1 : outBack((t - ROLL_AT) / 0.6)
			q.save()
			q.beginPath()
			q.rect(cell(3) - em * 0.4, middle - em * 0.46, em * 0.8, em * 0.92)
			q.clip()
			q.translate(cell(3), middle)
			q.scale(last, last)
			q.fillText("6", 0, base - middle - roll * em)
			q.fillText("7", 0, base - middle + (1 - roll) * em)
			q.restore()
		}

		const open = still ? 0 : outCubic((t - OPEN_AT) / 0.9)
		if (open > 0) {
			const w = inner * open
			const h = (ZERO.height - ZERO.line) * em * open
			q.globalCompositeOperation = "destination-out"
			q.beginPath()
			q.roundRect(zeroX - w / 2, middle - h / 2, w, h, w / 2)
			q.fill()
		}
	}

	draw(0)
	if (still) return world.wait(3200)
	return new Promise<void>(resolve => {
		let startedAt = 0
		const tick = (time: number) => {
			startedAt ||= time
			const t = (time - startedAt) / 1000
			if (t >= ZOOM_AT + ZOOM_FOR) {
				canvas.width = canvas.height = 1
				resolve()
				return
			}
			draw(t)
			world.frame(tick)
		}
		world.frame(tick)
	})
}
