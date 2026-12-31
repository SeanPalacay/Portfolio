import { type World } from "./world"

export type Point = [number, number]

/* scatter stars, then join a few near neighbours into constellations */
export function stars(
	n: number,
	place: (a: number, b: number) => Point,
	skip: (p: Point) => boolean,
	groups: number,
	reach: number
) {
	let k = 7
	const rand = () => {
			const v = Math.sin(++k * 127.1 + 3.3) * 43758.5453
			return v - Math.floor(v)
		},
		pts: Point[] = [],
		lines: [Point, Point][] = []
	for (let i = 0; i < n * 3 && pts.length < n; i++) {
		const p = place(rand(), rand())
		if (!skip(p)) pts.push(p)
	}
	const used = new Set<number>()
	for (let c = 0; c < groups; c++) {
		let i = Math.floor(rand() * pts.length)
		if (used.has(i)) continue
		used.add(i)
		for (let q = 0; q < 5; q++) {
			let b = -1,
				bd = reach
			pts.forEach((p, j) => {
				const d = Math.hypot(p[0] - pts[i]![0], p[1] - pts[i]![1])
				if (
					!used.has(j) &&
					d > reach * 0.22 &&
					d < bd &&
					!skip([(p[0] + pts[i]![0]) / 2, (p[1] + pts[i]![1]) / 2])
				) {
					bd = d
					b = j
				}
			})
			if (b < 0) break
			lines.push([pts[i]!, pts[b]!])
			used.add(b)
			i = b
		}
	}
	return { pts, lines }
}
const svgEl = (n: string, a: Record<string, string | number>) => {
	const e = document.createElementNS("http://www.w3.org/2000/svg", n) as SVGElement
	for (const [k, value] of Object.entries(a)) e.setAttribute(k, String(value))
	return e
}
/** The night sky of the dark bands, and the logo as a constellation. */
export function createSkies(world: World) {
	let drawing = 0
	async function skies() {
		const mine = ++drawing
		const bands = [...world.root.querySelectorAll(".band.night")].map(sec => {
			const b = sec.getBoundingClientRect(),
				w = b.width,
				h = b.height,
				box = [...sec.querySelectorAll("h2,h3,p,li,figure,.stack,.mark")].map(e => {
					const q = e.getBoundingClientRect()
					return [
						q.left - b.left - 16,
						q.top - b.top - 12,
						q.right - b.left + 16,
						q.bottom - b.top + 12,
					]
				})
			return { sec, w, h, box }
		})
		for (const { sec, w, h, box } of bands) {
			await world.nextFrame()
			if (mine !== drawing) return
			const sky = stars(
					Math.round(Math.min(170, (w * h) / 8500)),
					(x, y) => [x * w, y * h],
					p => box.some(q => p[0] > q[0]! && p[0] < q[2]! && p[1] > q[1]! && p[1] < q[3]!),
					12,
					Math.min(210, w * 0.3)
				),
				v = svgEl("svg", {
					"class": "sky",
					"aria-hidden": "true",
					"viewBox": `0 0 ${w} ${h}`,
					"preserveAspectRatio": "none",
				})
			sky.lines.forEach(([a, c]) =>
				v.append(svgEl("line", { x1: a[0], y1: a[1], x2: c[0], y2: c[1] }))
			)
			sky.pts.forEach((p, i) => {
				const c = svgEl("circle", { cx: p[0], cy: p[1], r: [1, 1.4, 2][i % 3]! })
				c.style.animationDelay = `${-((i * 0.37) % 4)}s`
				v.append(c)
			})
			sec.querySelector(".sky")?.remove()
			sec.prepend(v)
		}
	}
	const drawMark = () => {
		const m = world.root.querySelector(".mark"),
			d = world.logoPath
		if (!m) return
		// One path per line, because a dash starts again at every "M".
		const lines = (d.match(/M[^M]*/g) ?? []).map(line => svgEl("path", { d: line, pathLength: 1 }))
		m.replaceChildren(...lines)
		const kept: Point[] = []
		for (const c of d.match(/[MLC][^MLCZ]*/g) ?? []) {
			const q = c.slice(1).trim().split(/[ ,]+/).map(Number),
				p = q.slice(-2) as Point
			if (p.length === 2 && kept.every(k => Math.hypot(k[0] - p[0], k[1] - p[1]) > 62)) kept.push(p)
		}
		kept.forEach((p, i) => {
			const c = svgEl("circle", { cx: p[0], cy: p[1], r: [6, 8, 11][i % 3]! })
			c.style.animationDelay = `${-((i * 0.61) % 4)}s`
			const star = svgEl("g", {})
			star.append(c)
			m.append(star)
		})
	}
	drawMark()
	let cancel = () => {}
	const sky2 = () => {
		cancel()
		cancel = world.after(160, () => void skies())
	}
	let skyW = 0
	window.addEventListener(
		"resize",
		() => {
			if (innerWidth !== skyW) {
				skyW = innerWidth
				sky2()
			}
		},
		{ signal: world.signal }
	)
	void document.fonts.ready.then(() => {
		if (!world.signal.aborted) void skies()
	})
}
