import { loadBitmap } from "@/core/lib/static-asset"

import { asset, clamp, ease, mix, type World } from "./world"

type Paint = string | CanvasGradient
type Shape = string | Path2D
type Hole = () => void
type Picture = { bitmap: ImageBitmap | null }

export const trainAt = (world: World, ms: number) =>
	(((((ms - world.trainStart) / 1000 + 1) % 10.8) + 10.8) % 10.8) / 9.2

const LIGHTS = ["#ff5f57", "#febc2e", "#28c840"]
/** Keywords, names, text, comments, numbers and types, as a code editor colors them. */
const CODE = [
	"#c792ea",
	"#82aaff",
	"#c3e88d",
	"#56607f",
	"#f78c6c",
	"#ffcb6b",
	"#89ddff",
	"#d6deeb",
]

/** Every scene repaints the whole window each frame, and the pictures in it are 1600 wide. */
const MOST_PIXELS = 3_000_000
const FEWEST_PIXELS = 500_000

/** Flat drawings that continue the zoom inside the computer screen. */
export function createDrawings(world: World) {
	const W = 1600,
		H = 1000,
		TAU = Math.PI * 2
	const rnd = (n: number) => {
		const s = Math.sin(n * 127.1 + 11.7) * 43758.5453
		return s - Math.floor(s)
	}
	let g: CanvasRenderingContext2D
	const memo: Record<string, Path2D> = {},
		once = (k: string, f: () => Path2D) => memo[k] || (memo[k] = f())
	const path = (d: Shape) => (d instanceof Path2D ? d : new Path2D(d))
	const v = (n: number, a = 1) => `rgba(${n},${n},${n},${a})`
	const R = (x: number, y: number, w: number, h: number, c: Paint) => {
		g.fillStyle = c
		g.fillRect(x, y, w, h)
	}
	const P = (d: Shape, c: Paint) => {
		g.fillStyle = c
		g.fill(path(d))
	}
	const C = (x: number, y: number, r: number, c: Paint, ry?: number) => {
		g.fillStyle = c
		g.beginPath()
		g.ellipse(x, y, r, ry || r, 0, 0, TAU)
		g.fill()
	}
	const RR = (x: number, y: number, w: number, h: number, r: number, c: Paint) => {
		g.fillStyle = c
		g.beginPath()
		g.roundRect(x, y, w, h, r)
		g.fill()
	}
	const S = (d: Shape, c: Paint, w = 1) => {
		g.strokeStyle = c
		g.lineWidth = w
		g.lineCap = "round"
		g.stroke(path(d))
	}
	const lin = (
		x0: number,
		y0: number,
		x1: number,
		y1: number,
		...s: (string | [number, string])[]
	) => {
		const l = g.createLinearGradient(x0, y0, x1, y1)
		s.forEach((c, i) =>
			Array.isArray(c) ? l.addColorStop(c[0], c[1]) : l.addColorStop(i / (s.length - 1), c)
		)
		return l
	}
	/* one soft light, drawn once and stretched wherever a scene needs a glow */
	const halo = document.createElement("canvas")
	halo.width = halo.height = 256
	{
		const h = halo.getContext("2d")!,
			q = h.createRadialGradient(128, 128, 0, 128, 128, 128)
		q.addColorStop(0, "rgba(255,238,206,1)")
		q.addColorStop(0.45, "rgba(255,205,140,.32)")
		q.addColorStop(1, "rgba(255,190,120,0)")
		h.fillStyle = q
		h.fillRect(0, 0, 256, 256)
	}
	const glow = (x: number, y: number, r: number, a: number, ry = r) => {
		if (a <= 0.004) return
		const before = g.globalAlpha
		g.globalAlpha = before * Math.min(1, a)
		g.drawImage(halo, x - r, y - ry, r * 2, ry * 2)
		g.globalAlpha = before
	}

	/* last scene: the invoicing app with no internet, then back online */
	const T = (
		x: number,
		y: number,
		t: string,
		size: number,
		c: Paint,
		wt = 600,
		al: CanvasTextAlign = "left"
	) => {
		g.font = `${wt} ${size}px Geist,Arial,sans-serif`
		g.textAlign = al
		g.fillStyle = c
		g.fillText(t, x, y)
	}
	const cloud = (x: number, y: number, k: number, c: Paint, w: number) => {
		g.save()
		g.translate(x, y)
		g.scale(k, k)
		S("M -62 40H58C104 40 108 -22 62 -26C56 -84 -28 -92 -44 -36C-100 -42 -112 40 -62 40Z", c, w / k)
		g.restore()
	}
	const check = (x: number, y: number, k: number, c: Paint, w: number) =>
		S(`M${x - 14 * k} ${y}L${x - 4 * k} ${y + 10 * k}L${x + 15 * k} ${y - 11 * k}`, c, w)
	/* decoded away from the main thread, at the size it is shown, so no picture arrives mid-scroll */
	let loading = 0
	const pic = (n: string, width?: number) => {
			const picture: Picture = { bitmap: null }
			loading++
			loadBitmap(asset(n), world.signal, width)
				.then(
					bitmap => {
						picture.bitmap = bitmap
						world.onEnd(() => bitmap.close())
					},
					() => {}
				)
				.then(() => {
					if (--loading === 0) return redraw()
				})
				.catch(() => {})
			return picture
		},
		ok = (p: Picture): p is { bitmap: ImageBitmap } => p.bitmap !== null
	/* a short looping film: the lights go out, the app keeps working, then everything syncs */
	const nightOn = pic("night-on-2.webp"),
		nightOff = pic("night-off-2.webp"),
		phonePic = pic("phone-2.webp")
	const STORY = 17,
		seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a)),
		pop2 = (x: number) =>
			x <= 0 ? 0 : 1 + Math.pow(2, -9 * x) * Math.sin((x * 9 - 0.75) * 2.1) * -1
	function phone() {
		if (!ok(phonePic) || !ok(nightOn)) return phoneFlat()
		const time = clock / 1000,
			t = ((((clock - world.filmStart) / 1000) % STORY) + STORY) % STORY
		const flick = t > 4.55 && t < 5.05 ? (Math.sin(t * 61) > 0.1 ? 0.75 : 0.15) : 1,
			on =
				t < 4.55
					? 1
					: t < 5.05
						? flick * (1 - seg(t, 4.55, 5.05))
						: t < 10.4
							? 0
							: t < 10.9
								? (Math.sin(t * 53) > 0.2 ? 1 : 0.25) * seg(t, 10.4, 10.8)
								: 1
		const push = 1.02 + 0.02 * Math.sin(time * 0.16)
		g.save()
		g.translate(800 + Math.sin(time * 0.11) * 8, 450)
		g.scale(push, push)
		g.translate(-800, -450)
		if (ok(nightOff)) g.drawImage(nightOff.bitmap, 0, 0, W, H)
		g.globalAlpha = on
		g.drawImage(nightOn.bitmap, 0, 0, W, H)
		g.restore()
		if (on > 0.05)
			for (let i = 0; i < 9; i++)
				glow(
					120 + rnd(i + 3) * 1360,
					330 + rnd(i + 30) * 330,
					46,
					on * (0.05 + 0.12 * (0.5 + 0.5 * Math.sin(time * (0.7 + rnd(i)) + i * 2)))
				)
		glow(800, 430, 640, 0.1 + 0.05 * (1 - on), 520)
		g.drawImage(phonePic.bitmap, 0, 0, W, H)
		g.save()
		g.globalCompositeOperation = "multiply"
		g.fillStyle = lin(0, 720, 0, 1000, v(255), v(150 + 90 * on))
		g.fillRect(0, 716, W, 284)
		g.restore()
		const X0 = 602,
			Y0 = 84,
			SW = 396,
			SH = 852
		g.save()
		g.beginPath()
		g.roundRect(X0, Y0, SW, SH, 50)
		g.clip()
		R(X0, Y0, SW, SH, "#f3f3f3")
		const online = t < 4.8 || t > 10.7
		T(630, 122, "9:41", 19, "#080808")
		{
			const x = 950,
				c = "#080808"
			g.strokeStyle = c
			g.lineWidth = 3.2
			g.lineCap = "round"
			const p = t > 10.7 && t < 12 ? Math.floor((t * 5) % 4) : 4
			;[7, 14].forEach((q, i) => {
				g.globalAlpha = !online ? 0.38 : p > i + 1 ? 1 : 0.22
				g.beginPath()
				g.arc(x, 124, q, -Math.PI * 0.78, -Math.PI * 0.22)
				g.stroke()
			})
			g.globalAlpha = 1
			C(x, 122, 2.6, c)
			if (!online) {
				S("M937 126L963 103", "#f3f3f3", 7)
				S("M937 126L963 103", c, 3)
			}
		}
		RR(742, 100, 116, 28, 14, "#050505")
		T(630, 196, "Invoices", 40, "#080808")
		const press = (a: number) => {
			const d = t - a
			return d > 0 && d < 0.5 ? d / 0.5 : 0
		}
		const b1 = press(1.1) || press(7.05)
		RR(868, 160, 106, 46, 23, b1 ? "#5b8ff0" : "#2f6fe0")
		T(921, 190, "+ New", 20, "#fff", 600, "center")
		const say: [string, number] =
				t < 4.8
					? ["Online", 0]
					: t < 10.7
						? ["Offline. Your work is saved.", 1]
						: t < 13.6
							? ["Back online. Syncing…", 2]
							: ["All synced", 3],
			bh = 54,
			flash = Math.max(1 - seg(t, 4.8, 5.3), 0) * (t > 4.8 ? 1 : 0)
		RR(626, 224, 348, bh, 27, ["#bfeccb", "#c2482f", "#2f6fe0", "#bfeccb"][say[1]]!)
		if (flash) RR(626, 224, 348, bh, 27, v(255, flash * 0.6))
		T(800, 259, say[0], 21, say[1] === 0 || say[1] === 3 ? "#080808" : "#fff", 500, "center")
		if (say[1] === 2) {
			const q = seg(t, 10.9, 13.5)
			g.save()
			g.beginPath()
			g.roundRect(626, 224, 348, bh, 27)
			g.clip()
			R(626, 224 + bh - 5, 348 * q, 5, "#a9ccff")
			g.restore()
		}
		/* rows: [name, who, amount, time it appears, time it syncs] */
		const rows: [string, string, string, number, number][] = [
			["Invoice 5", "Santos Store", "₱1,475", 9.1, 12.9],
			["Invoice 4", "Reyes Hardware", "₱2,900", 6.5, 12.1],
			["Invoice 3", "Walk-in customer", "₱2,240", -9, -9],
			["Invoice 2", "Cruz Bakery", "₱560", -9, -9],
			["Invoice 1", "Lim Trading", "₱1,120", -9, -9],
		]
		let y = 300
		rows.forEach(([n, w, a, at, sy]) => {
			const k = ease(seg(t, at, at + 0.45))
			if (!k) return
			const h = 88 * k
			g.save()
			g.globalAlpha = k
			RR(626, y, 348, Math.max(1, h - 10), 17, "#fff")
			g.beginPath()
			g.roundRect(626, y, 348, Math.max(1, h - 10), 17)
			g.clip()
			const done = t > sy,
				cy = y + 39
			if (done) {
				const z = sy < 0 ? 1 : Math.max(0, pop2(seg(t, sy, sy + 0.6)))
				C(661, cy, 17 * z, "#1f9d55")
				if (z > 0.4) check(661, cy, 0.55 * z, "#fff", 3.2)
			} else {
				const wait = t > 10.9
				g.strokeStyle = wait ? "#2f6fe0" : "#d9822b"
				g.lineWidth = 2.6
				if (wait) {
					g.beginPath()
					g.arc(661, cy, 15, time * 6, time * 6 + 4.2)
					g.stroke()
				} else {
					g.setLineDash([5, 4.4])
					g.beginPath()
					g.arc(661, cy, 15, 0, TAU)
					g.stroke()
					g.setLineDash([])
				}
			}
			T(692, y + 35, n, 21, "#080808")
			T(692, y + 59, done ? (sy < 0 ? w : "Synced") : "Saved on this phone", 16, "#555", 400)
			T(956, y + 35, a, 21, "#080808", 600, "right")
			g.restore()
			y += h
		})
		/* the form slides up twice; the second time there is no internet at all */
		const form = (a: number, b: number, who: string, item: string, amt: number, sv: number) => {
			const u = ease(seg(t, a, a + 0.5)) * (1 - ease(seg(t, b, b + 0.4)))
			if (!u) return
			R(X0, Y0, SW, SH, v(0, 0.42 * u))
			const fy = mix(960, 300, u)
			RR(X0, fy, SW, 700, 34, "#fff")
			RR(770, fy + 12, 60, 5, 3, "#c4c4c4")
			T(630, fy + 58, "New invoice", 28, "#080808")
			const type = (str: string, p: number) => str.slice(0, Math.round(str.length * p)),
				p1 = seg(t, a + 0.55, a + 1.25),
				p2 = seg(t, a + 1.35, a + 2.05),
				F = (yy: number, l: string, val: string, act: boolean) => {
					T(630, yy, l, 16, "#555", 400)
					RR(626, yy + 10, 348, 50, 13, "#f0f0f0")
					if (act)
						S(
							`M639 ${yy + 11}H961Q973 ${yy + 11} 973 ${yy + 23}V${yy + 47}Q973 ${yy + 59} 961 ${yy + 59}H639Q627 ${yy + 59} 627 ${yy + 47}V${yy + 23}Q627 ${yy + 11} 639 ${yy + 11}Z`,
							"#080808",
							2.2
						)
					T(644, yy + 42, val, 20, "#080808", 500)
					if (act && time % 0.9 < 0.5) {
						g.font = "500 20px Geist,Arial,sans-serif"
						g.textAlign = "left"
						R(647 + g.measureText(val).width, yy + 23, 2.2, 24, "#080808")
					}
				}
			F(fy + 92, "Customer", type(who, p1), p1 > 0 && p1 < 1)
			F(fy + 172, "Item", type(item, p2), p2 > 0 && p2 < 1)
			T(630, fy + 278, "Total", 20, "#555", 400)
			T(
				972,
				fy + 280,
				`₱${Math.round(amt * ease(seg(t, a + 1.8, a + 2.4))).toLocaleString("en-US")}`,
				30,
				"#080808",
				600,
				"right"
			)
			const bp = t > sv && t < sv + 0.25
			RR(626, fy + 302, 348, 56, 28, bp ? "#5b8ff0" : "#2f6fe0")
			T(800, fy + 338, t < 4.8 ? "Send invoice" : "Save on this phone", 21, "#fff", 600, "center")
		}
		form(1.35, 6.05, "Reyes Hardware", "Cement, 10 bags", 2900, 5.8)
		form(7.3, 8.95, "Santos Store", "Rice, 25 kg", 1475, 8.7)
		for (const [a, x, yy] of [
			[1.1, 921, 183],
			[5.8, 800, 630],
			[7.05, 921, 183],
			[8.7, 800, 630],
		] as const) {
			const d = t - a + 0.18
			if (d > 0 && d < 0.75) {
				const q = d / 0.75
				C(x, yy, 10 + 34 * q, v(120, 0.42 * (1 - q)))
				C(x, yy, 15, v(90, 0.5 * (1 - q)))
			}
		}
		g.fillStyle = lin(X0, Y0, X0 + SW, Y0 + 560, v(255, 0.16), v(255, 0.03), v(255, 0), v(255, 0))
		g.beginPath()
		g.moveTo(X0, Y0)
		g.lineTo(X0 + SW * 0.62, Y0)
		g.lineTo(X0, Y0 + 520)
		g.fill()
		g.restore()
		g.save()
		g.globalCompositeOperation = "lighter"
		glow(800, 968, 330, 0.2 + 0.14 * (1 - on), 46)
		g.restore()
	}
	function phoneFlat() {
		R(0, 0, W, H, lin(0, 0, 0, 1000, "#0b0b0b", "#1c1c1c", "#0a0a0a"))
		glow(800, 420, 700, 0.2, 520)
		/* signal: broken on the left, whole on the right */
		g.save()
		g.lineWidth = 2.5
		for (let i = 0; i < 5; i++) {
			const q = 300 + i * 92,
				a = 0.5 - i * 0.085
			g.strokeStyle = v(255, a)
			g.setLineDash([5, 20])
			g.beginPath()
			g.arc(800, 440, q, Math.PI * 0.72, Math.PI * 1.28)
			g.stroke()
			g.setLineDash([])
			g.beginPath()
			g.arc(800, 440, q, -Math.PI * 0.28, Math.PI * 0.28)
			g.stroke()
		}
		g.restore()
		C(330, 400, 128, "#101010")
		cloud(330, 408, 1.05, "#fff", 6)
		S("M250 478L414 312", "#101010", 22)
		S("M250 478L414 312", "#fff", 6)
		T(330, 574, "No internet", 34, "#fff", 500, "center")
		C(1270, 400, 128, "#101010")
		cloud(1270, 408, 1.05, "#fff", 6)
		check(1270, 400, 1.7, "#fff", 7)
		T(1270, 574, "Back online", 34, "#fff", 500, "center")
		RR(588, 78, 424, 1000, 62, "#050505")
		g.strokeStyle = "#fff"
		g.lineWidth = 3
		g.beginPath()
		g.roundRect(588, 78, 424, 1000, 62)
		g.stroke()
		RR(602, 92, 396, 980, 50, "#f4f4f4")
		RR(742, 108, 116, 26, 13, "#050505")
		T(630, 204, "Invoices", 42, "#080808")
		g.strokeStyle = "#080808"
		g.lineWidth = 5
		g.lineCap = "round"
		for (const q of [12, 24]) {
			g.beginPath()
			g.arc(942, 202, q, -Math.PI * 0.78, -Math.PI * 0.22)
			g.stroke()
		}
		C(942, 201, 4, "#080808")
		S("M918 206L964 172", "#f4f4f4", 13)
		S("M918 206L964 172", "#080808", 5)
		RR(626, 230, 348, 56, 28, "#080808")
		T(800, 266, "Offline. Your work is saved.", 22, "#fff", 500, "center")
		;(
			[
				["Invoice 1", "₱1,120"],
				["Invoice 2", "₱560"],
				["Invoice 3", "₱2,240"],
				["Invoice 4", "₱890"],
				["Invoice 5", "₱1,475"],
			] as const
		).forEach(([n, a], i) => {
			const y = 308 + i * 108
			RR(626, y, 348, 94, 18, "#fff")
			g.strokeStyle = "#c6c6c6"
			g.lineWidth = 1.5
			g.beginPath()
			g.roundRect(626, y, 348, 94, 18)
			g.stroke()
			C(664, y + 47, 19, "#080808")
			check(664, y + 47, 0.62, "#fff", 3.5)
			T(698, y + 42, n, 24, "#080808")
			T(698, y + 69, "Saved on this phone", 17, "#555", 400)
			T(954, y + 42, a, 24, "#080808", 600, "right")
		})
	}
	let typed = 1,
		caret = false
	function screen(hole: Hole) {
		let left = typed * 20500,
			end = null
		R(0, 0, W, H, "#0c0e16")
		R(0, 0, W, 62, "#151826")
		for (let i = 0; i < 3; i++) C(38 + i * 30, 31, 8, LIGHTS[i]!)
		RR(210, 14, 230, 48, 8, "#0c0e16")
		RR(238, 34, 130, 8, 4, "#ffa84f")
		RR(480, 34, 110, 8, 4, "#5a5a5a")
		RR(640, 34, 150, 8, 4, "#5a5a5a")
		R(0, 61, 210, 1, "#333")
		R(440, 61, 1160, 1, "#333")
		R(180, 62, 1, 938, "#2c2c2c")
		for (let i = 0; i < 19; i++)
			RR(
				30 + (i % 4 ? 24 : 0),
				102 + i * 46,
				54 + rnd(i) * 56,
				8,
				4,
				i === 4 ? "#ffa84f" : ["#4a5d86", "#5b6a8c", "#3f7f86"][i % 3]!
			)
		for (let r = 0; r < 34; r++) {
			RR(210, 96 + r * 27, 14, 6, 3, "#3a3a3a")
			if (r === 13) R(181, 86 + r * 27, W, 26, v(255, 0.06))
			let x = 258 + [0, 1, 2, 2, 3, 3, 2, 1, 1, 0][r % 10]! * 38
			if (rnd(r + 77) < 0.1) continue
			for (let k = 0; k < 3 + rnd(r) * 8; k++) {
				const w = 22 + rnd(r * 17 + k) * 104
				if (x + w > 1540) break
				const z = Math.min(w, left)
				if (z > 0) {
					end = [x + z + 7, 87 + r * 27]
					RR(x, 95 + r * 27, z, 8, 4, CODE[Math.floor(rnd(r * 7 + k * 3) * CODE.length)]!)
				}
				left -= w
				x += w + 13
			}
		}
		if (caret && end && typed < 1) R(end[0]!, end[1]!, 4, 24, "#fff")
		glow(800, 450, 560, 0.2, 420)
		RR(568, 256, 464, 350, 16, v(0, 0.55))
		RR(576, 262, 448, 336, 12, "#f6f6f6")
		for (let i = 0; i < 3; i++) C(600 + i * 20, 293, 5.5, LIGHTS[i]!)
		RR(690, 284, 280, 18, 9, "#dedede")
		hole()
		S("M600 324H1000V574H600Z", "#cfcfcf", 1)
		pals()
		P("M1012 566L1012 622L1027 609L1038 632L1050 626L1039 604L1058 602Z", "#fff")
		S("M1012 566L1012 622L1027 609L1038 632L1050 626L1039 604L1058 602Z", "#000", 2.4)
	}
	/* three small helpers standing on the window: ask, find, answer */
	let clock = 0
	function pals() {
		const t = clock / 1000,
			hop = (p: number, a = 7) => Math.abs(Math.sin(t * 2.1 + p)) * -a,
			blink = (p: number) => ((t + p) % 3.4 < 0.14 ? 0.12 : 1)
		const body = (d: Shape, x: number, y: number, c: string, r = 0) => {
				g.save()
				g.translate(x, y)
				g.rotate(r)
				S(d, "#0a0a0a", 18)
				P(d, c)
				g.restore()
			},
			eyes = (x: number, y: number, gap: number, b: number) => {
				for (const k of [-1, 1]) C(x + k * gap, y, 6, "#0a0a0a", 8.5 * b)
			},
			leg = (x: number, y: number) => {
				S(`M${x - 13} ${y}V262M${x + 13} ${y}V262`, "#0a0a0a", 16)
				S(
					`M${x - 13} ${y}V259M${x + 13} ${y}V259M${x - 13} 259H${x - 21}M${x + 13} 259H${x + 21}`,
					"#fff",
					6
				)
			},
			limb = (d: Shape) => {
				S(d, "#0a0a0a", 16)
				S(d, "#fff", 6)
			}
		{
			const x = 655,
				h = hop(0),
				y = 200 + h
			leg(x, y + 22)
			limb(`M${x - 46} ${y}Q${x - 66} ${y - 6} ${x - 70} ${y - 30 + Math.sin(t * 7) * 9}`)
			body(
				"M -30 -38H30Q50 -38 50 -18V12Q50 32 30 32H-4L-26 50L-24 32H-30Q-50 32 -50 12V-18Q-50 -38 -30 -38Z",
				x,
				y,
				"#5fd3c4"
			)
			eyes(x, y - 8, 15, blink(0))
			S(`M${x - 9} ${y + 11}Q${x} ${y + 20} ${x + 9} ${y + 11}`, "#0a0a0a", 4)
		}
		{
			const x = 800,
				h = hop(1.1),
				y = 190 + h,
				a = Math.sin(t * 1.3) * 0.09
			leg(x, y + 38)
			g.save()
			g.translate(x, y)
			g.rotate(a)
			S("M32 -32L62 -62", "#0a0a0a", 30)
			S("M32 -32L62 -62", "#ff8d5c", 15)
			C(0, 0, 54, "#0a0a0a")
			C(0, 0, 46, "#ff8d5c")
			C(0, 0, 34, "#cfeeff")
			P("M -24 -12A28 28 0 0 1 -6 -27L-2 -20A21 21 0 0 0 -17 -8Z", "#fff")
			g.restore()
			const k = Math.sin(t * 0.9) * 7
			eyes(x + k, y - 1, 12, blink(1.3))
			S(`M${x + k - 6} ${y + 15}H${x + k + 6}`, "#0a0a0a", 4)
		}
		{
			const x = 945,
				h = hop(2.2),
				y = 196 + h
			leg(x, y + 40)
			limb(`M${x + 38} ${y + 4}Q${x + 56} ${y} ${x + 62} ${y - 20}`)
			body("M -38 -54H16L38 -32V44H-38Z", x, y, "#ffd27a")
			P(`M${x + 16} ${y - 54}V${y - 32}H${x + 38}Z`, "#e0a23c")
			eyes(x - 2, y - 14, 13, blink(2.4))
			S(`M${x - 11} ${y + 3}Q${x - 2} ${y + 13} ${x + 7} ${y + 3}`, "#0a0a0a", 4)
			S(`M${x - 24} ${y + 22}H${x + 22}M${x - 24} ${y + 33}H${x + 8}`, "#b98a3a", 4)
			C(x + 64, y - 34, 19, "#0a0a0a")
			C(x + 64, y - 34, 15, "#5fd07a")
			S(`M${x + 57} ${y - 34}L${x + 62} ${y - 29}L${x + 71} ${y - 40}`, "#0a0a0a", 4)
		}
		/* the AI coding tools Sean uses, as plain names */
		;(
			[
				["Claude Code", 578, 152, "#f0a37f"],
				["Cursor", 738, 104, "#e9edf5"],
				["Codex", 850, 98, "#9fe0c4"],
			] as const
		).forEach(([n, x, w, c]) => {
			RR(x - 5, 613, w + 10, 50, 25, "#0a0a0a")
			RR(x, 618, w, 40, 20, c)
			T(x + w / 2, 645, n, 20, "#0a0a0a", 600, "center")
		})
	}
	/* scene 3: rendered city, with a moving train, cars, moon and clouds drawn on top */
	const cityPic = pic("city-2.webp"),
		nearPic = pic("city-near-2.webp"),
		trainPic = pic("train-2.webp"),
		glowPic = pic("train-glow-2.webp")
	function city(hole: Hole) {
		if (!ok(cityPic)) return cityFlat(hole)
		const t = clock / 1000
		R(0, 0, W, H, lin(0, 0, 0, 640, "#03050f", "#0a1030", "#2b2358", [1, "#b0563f"]))
		for (let i = 0; i < 130; i++) {
			const y = rnd(i + 99) * 330
			C(
				rnd(i) * W,
				y,
				0.5 + rnd(i + 7) * 1.1,
				v(255, (0.75 - y / 480) * (0.7 + 0.3 * Math.sin(t * (0.6 + rnd(i + 3)) + i)))
			)
		}
		glow(1322, 104, 250, 0.3)
		C(1322, 104, 47, lin(1285, 70, 1365, 140, "#fff6dc", "#f0cf94"))
		for (const [x, y, q, a] of [
			[1308, 92, 12, 0.13],
			[1336, 112, 9, 0.12],
			[1318, 122, 7, 0.1],
			[1340, 86, 6, 0.09],
			[1300, 112, 5, 0.09],
		] as const)
			C(x, y, q, v(60, a))
		for (let i = 0; i < 5; i++) {
			const x = ((i * 430 + t * (4 + i * 1.3)) % 2300) - 350,
				y = [70, 150, 215, 110, 265][i]
			glow(x, y!, 300, 0.05 + rnd(i) * 0.05, 26 + rnd(i + 2) * 22)
			glow(x + 130, y! + 14, 210, 0.05, 18)
		}
		g.drawImage(cityPic.bitmap, 0, 0, W, H)
		if (ok(nearPic)) g.drawImage(nearPic.bitmap, 640, 330, 320, 200)
		glow(800, 22, 34 + 10 * Math.sin(t * 2.2), 0.35 + 0.35 * Math.sin(t * 2.2))
		g.save()
		g.beginPath()
		g.rect(0, 702, W, 298)
		g.clip()
		g.globalCompositeOperation = "lighter"
		for (let i = 0; i < 10; i++) {
			const x0 = [-32, -23.4, 22.4, 31.6][i % 4],
				u = (t * (0.055 + rnd(i) * 0.02) + rnd(i + 40)) % 1,
				toward = i % 4 === 1 || i % 4 === 3,
				d = toward ? 265 - u * 112 : 153 + u * 112,
				k = 1600 / d,
				x = 800 + x0! * k,
				y = 600 + 16.6 * k,
				a = Math.min(1, u * 6, (1 - u) * 6) * (toward ? 1 : 0.4)
			for (const q of [-0.62, 0.62]) {
				if (toward) glow(x + q * k, y, 15, 0.95 * a)
				else C(x + q * k, y, 4, `rgba(255,60,40,${a})`)
				R(
					x + q * k - 1.5,
					y + 4,
					3,
					toward ? 58 : 30,
					lin(
						0,
						y,
						0,
						y + 60,
						toward ? `rgba(255,225,170,${0.5 * a})` : `rgba(255,50,30,${0.6 * a})`,
						"rgba(255,120,60,0)"
					)
				)
			}
		}
		g.restore()
		/* the train passes, then the line stays quiet for a moment */
		if (ok(trainPic)) {
			const u = trainAt(world, clock)
			if (u < 1) {
				const x = -1640 + u * 3280,
					sway = Math.sin(t * 9) * 0.25
				g.save()
				g.beginPath()
				g.rect(0, 0, W, 652.5)
				g.clip()
				g.drawImage(trainPic.bitmap, x, 550 + sway, W, 120)
				g.globalCompositeOperation = "lighter"
				g.globalAlpha = 0.6
				g.drawImage(trainPic.bitmap, x, 550 + sway, W, 120)
				g.restore()
				g.save()
				g.globalCompositeOperation = "lighter"
				if (ok(glowPic)) {
					g.globalAlpha = 0.8
					g.drawImage(glowPic.bitmap, x, 640, W, 38)
					g.globalAlpha = 0.3
					g.save()
					g.translate(0, 925)
					g.scale(1, -1)
					g.drawImage(glowPic.bitmap, x, 0, W, 150)
					g.restore()
					g.globalAlpha = 1
				}
				const hx = x + 1540,
					hy = 643
				glow(hx, hy, 70, 0.8)
				g.save()
				g.beginPath()
				g.moveTo(hx, hy - 3)
				g.lineTo(hx + 420, hy - 46)
				g.lineTo(hx + 420, hy + 10)
				g.lineTo(hx, hy + 3)
				g.fillStyle = lin(hx, 0, hx + 420, 0, v(255, 0.4), v(255, 0))
				g.fill()
				g.restore()
				g.restore()
			}
		}
		hole()
	}
	function cityFlat(hole: Hole) {
		R(0, 0, W, H, lin(0, 0, 0, 900, "#040404", "#0e0e0e", "#4a4a4a", "#c2c2c2"))
		for (let i = 0; i < 110; i++) {
			const y = rnd(i + 99) * 360
			C(rnd(i) * W, y, 0.6 + rnd(i + 7) * 1.4, v(255, 0.8 - y / 520))
		}
		glow(1240, 190, 260, 0.3)
		C(1240, 190, 66, "#fff")
		C(1262, 176, 13, v(0, 0.07))
		C(1222, 208, 18, v(0, 0.06))
		const bank = (
			n: number,
			base: number,
			min: number,
			vr: number,
			col: string,
			edge: string,
			lit: string,
			sd: number,
			w0: number,
			gap: number,
			dn: number
		) => {
			let x = -30
			for (let i = 0; i < n; i++) {
				const w = w0 + rnd(i + sd) * 58,
					h = min + rnd(i * 3 + sd) * vr
				if (!(gap && x + w > 640 && x < 960)) {
					R(x, base - h, w, h, col)
					R(x, base - h, 2.5, h, edge)
					if (i % 3 === 0) {
						R(x + w * 0.4, base - h - 56, 3, 56, col)
						C(x + w * 0.4 + 1.5, base - h - 56, 2.5, "#fff")
					}
					if (i % 4 === 1) R(x + w * 0.2, base - h - 16, w * 0.5, 16, col)
					const k = `b${sd}${i}`
					P(
						once(k, () => {
							const p = new Path2D()
							for (let a = 10; a < w - 12; a += 13)
								for (let b = 14; b < h - 8; b += 17)
									if (rnd(a * 3 + b * 7 + i + sd) > dn) p.rect(x + a, base - h + b, 7, 9)
							return p
						}),
						lit
					)
				}
				x += w + 5
			}
		}
		bank(26, 880, 330, 250, "#777", v(255, 0.2), v(255, 0.2), 10, 46, 0, 0.4)
		R(0, 520, W, 380, lin(0, 520, 0, 900, v(200, 0), v(200, 0.4)))
		bank(22, 900, 240, 270, "#2c2c2c", v(255, 0.3), v(255, 0.45), 30, 56, 0, 0.55)
		bank(15, 930, 230, 300, "#090909", v(255, 0.5), v(255, 0.92), 50, 84, 1, 0.66)
		glow(800, 500, 460, 0.2, 560)
		R(
			660,
			212,
			280,
			740,
			lin(660, 0, 940, 0, "#fdfdfd", [0.7, "#d6d6d6"], [0.702, "#6e6e6e"], "#3a3a3a")
		)
		R(700, 172, 196, 40, "#d9d9d9")
		R(856, 172, 40, 40, "#6a6a6a")
		R(797, 72, 5, 100, "#fff")
		C(799.5, 72, 5, "#fff")
		glow(800, 72, 44, 0.7)
		S(
			once("fins", () => {
				const p = new Path2D()
				for (let x = 670; x < 940; x += 10) {
					p.moveTo(x, 214)
					p.lineTo(x, 950)
				}
				return p
			}),
			v(0, 0.09),
			1.4
		)
		for (let r = 0; r < 13; r++)
			for (let k = 0; k < 5; k++) {
				const x = 678 + k * 50,
					y = 236 + r * 52
				if (r > 2 && r < 6 && k > 0 && k < 4) continue
				const on = rnd(r * 5 + k) > 0.62
				R(x, y, 38, 34, on ? (k > 3 ? "#f5f5f5" : "#fff") : "#101010")
				if (on) S(`M${x} ${y}H${x + 38}V${y + 34}H${x}Z`, v(0, 0.35), 1)
				else
					S(
						`M${x + 5} ${y + 28}L${x + 26} ${y + 4}M${x + 14} ${y + 30}L${x + 33} ${y + 8}`,
						v(255, 0.22),
						2
					)
			}
		R(724, 402, 152, 106, "#050505")
		hole()
		R(724, 508, 152, 6, "#fff")
		R(0, 856, W, 3, "#fff")
		R(0, 859, W, 18, "#1b1b1b")
		for (let i = 0; i < 9; i++)
			R(60 + i * 190, 877, 30, 123, lin(60 + i * 190, 0, 90 + i * 190, 0, "#3d3d3d", "#0c0c0c"))
		for (let i = 0; i < 4; i++) {
			RR(250 + i * 258, 792, 250, 64, 8, lin(0, 792, 0, 856, "#fff", "#a8a8a8"))
			R(250 + i * 258, 838, 250, 4, "#111")
			for (let k = 0; k < 6; k++) RR(264 + i * 258 + k * 39, 803, 30, 24, 3, "#101010")
		}
		P("M250 812L-60 780V850L250 836Z", lin(-60, 0, 250, 0, v(255, 0), v(255, 0.3)))
		R(0, 956, W, 44, "#040404")
		S(
			once("cars", () => {
				const p = new Path2D()
				for (let i = 0; i < 44; i++) {
					const x = rnd(i) * W,
						y = 962 + rnd(i + 8) * 34
					p.moveTo(x, y)
					p.lineTo(x + 30 + rnd(i + 4) * 130, y)
				}
				return p
			}),
			v(255, 0.6),
			1.6
		)
	}
	/* scene 4: a rendered training room with Sean's own photos in the frames */
	const teamPicR = pic("team-2.webp"),
		teamNear = pic("team-near-2.webp")
	const shots: Record<string, Picture> = {}
	const shot = (n: string) => shots[n] || (shots[n] = pic(`photos/${n}.webp`, 760))
	const SLOTS: [number, number, number, number, string[]][] = [
		[170, 104, 380, 253, ["certificate"]],
		[635, 84, 330, 220, ["interns"]],
		[1050, 104, 380, 253, ["explaining", "booth"]],
		[170, 392, 180, 240, ["speaking"]],
		[380, 392, 170, 113, ["court"]],
		[380, 519, 170, 113, ["catalyst"]],
		[1050, 392, 380, 181, ["notarioph"]],
	]
	const cover = (
		im: ImageBitmap,
		x: number,
		y: number,
		w: number,
		h: number,
		z: number,
		a: number
	) => {
		const iw = im.width,
			ih = im.height,
			k = Math.max(w / iw, h / ih) * z,
			W2 = iw * k,
			H2 = ih * k
		g.save()
		g.globalAlpha *= a
		g.beginPath()
		g.rect(x, y, w, h)
		g.clip()
		g.drawImage(im, x + (w - W2) * 0.5, y + (h - H2) * 0.4, W2, H2)
		g.restore()
	}
	function team(hole: Hole) {
		if (!ok(teamPicR)) return teamFlat(hole)
		const t = clock / 1000
		g.drawImage(teamPicR.bitmap, 0, 0, W, H)
		if (ok(teamNear)) g.drawImage(teamNear.bitmap, 584, 310, 432, 310)
		SLOTS.forEach(([x, y, w, h, names], i) => {
			const n = names.length,
				u = t / 6.5 + i * 0.37,
				k = Math.floor(u) % n,
				f = n > 1 ? clamp(((u % 1) - 0.86) / 0.14) : 0
			;(
				[
					[k, 1],
					[(k + 1) % n, ease(f)],
				] as const
			).forEach(([j, a], q) => {
				if (q && !f) return
				const im = shot(names[j]!)
				if (ok(im)) cover(im.bitmap, x, y, w, h, 1.02 + 0.022 * Math.sin(t * 0.35 + i * 1.7 + j), a)
			})
			const top = y < 200
			R(x, y, w, h, lin(0, y, 0, y + h, v(0, top ? 0.02 : 0.2), v(0, top ? 0.34 : 0.12)))
			g.save()
			g.beginPath()
			g.rect(x, y, w, h)
			g.clip()
			if (top) glow(x + w / 2, y + 4, w * 0.52, 0.2, h * 0.55)
			const sx = x - w + ((t * 0.05 + i * 0.13) % 1) * w * 3
			g.fillStyle = lin(sx, 0, sx + w * 0.5, 0, v(255, 0), v(255, 0.07), v(255, 0))
			g.beginPath()
			g.moveTo(sx, y)
			g.lineTo(sx + w * 0.32, y)
			g.lineTo(sx + w * 0.5, y + h)
			g.lineTo(sx + w * 0.18, y + h)
			g.fill()
			g.restore()
			S(`M${x} ${y}H${x + w}V${y + h}H${x}Z`, v(0, 0.5), 1.6)
		})
		for (let i = 0; i < 46; i++) {
			const x = (rnd(i) * W + Math.sin(t * 0.2 + i) * 30 + W) % W,
				y = (((rnd(i + 60) * 640 - t * (3 + rnd(i + 9) * 5)) % 640) + 640) % 640
			C(x, y, 0.7 + rnd(i + 4) * 1.1, v(255, 0.1 + 0.16 * Math.sin(t * 0.8 + i * 2) ** 2))
		}
		glow(800, 465, 330, 0.09, 240)
		R(594, 334, 412, 262, "#060606")
		hole()
		g.save()
		g.fillStyle = lin(600, 340, 1000, 590, v(255, 0.05), v(255, 0), v(255, 0))
		g.fillRect(600, 340, 400, 250)
		g.restore()
	}
	function teamFlat(hole: Hole) {
		R(0, 0, W, H, lin(0, 100, 0, 760, "#8e8e8e", "#dedede", "#f3f3f3"))
		glow(800, 380, 640, 0.9, 460)
		R(0, 0, W, 104, "#070707")
		R(0, 104, W, 2, "#fff")
		for (const x of [330, 800, 1270]) {
			P(
				`M${x - 26} 106H${x + 26}L${x + 210} 720H${x - 210}Z`,
				lin(0, 106, 0, 720, v(255, 0.5), v(255, 0))
			)
			R(x - 30, 96, 60, 12, "#fff")
		}
		R(0, 726, W, 8, "#fff")
		R(0, 734, W, 266, lin(0, 734, 0, 1000, "#3a3a3a", "#050505"))
		for (const x of [196, 1200]) {
			R(x + 10, 262, 212, 240, v(0, 0.16))
			R(x, 250, 212, 240, "#0a0a0a")
			R(x + 8, 258, 196, 224, "#fff")
		}
		P(
			once("pr1", () => {
				const p = new Path2D()
				for (let a = 0; a < 7; a++)
					for (let b = 0; b < 8; b++) {
						const q = 2 + ((a + b) % 7) * 1.3
						p.moveTo(228 + a * 25 + q, 278 + b * 26)
						p.arc(228 + a * 25, 278 + b * 26, q, 0, TAU)
					}
				return p
			}),
			"#111"
		)
		g.save()
		g.translate(1238, 290)
		g.scale(0.168, 0.168)
		g.fillStyle = "#111"
		g.fill(world.logo, "evenodd")
		g.restore()
		R(548, 214, 528, 352, v(0, 0.18))
		R(534, 194, 532, 352, "#0a0a0a")
		hole()
		P(
			"M1090 690C1080 610 1086 556 1110 520Q1150 498 1190 520C1214 556 1220 610 1210 760H1090Z",
			lin(1080, 0, 1220, 0, "#2b2b2b", "#0b0b0b")
		)
		P("M1112 522L1046 442L1060 426L1142 502Z", "#1b1b1b")
		S("M1112 522L1046 442", v(255, 0.6), 2)
		C(1052, 432, 13, "#c9c9c9")
		R(1139, 484, 24, 32, "#a6a6a6")
		C(1150, 456, 37, lin(1113, 0, 1187, 0, "#e2e2e2", "#8c8c8c"), 42)
		P("M1111 452C1106 402 1196 398 1190 458C1180 432 1140 428 1111 452Z", "#0a0a0a")
		S("M1138 518L1150 540L1162 518", "#f0f0f0", 3)
		P("M250 676H1350L1560 1000H40Z", lin(0, 676, 0, 1000, "#5a5a5a", "#101010"))
		R(250, 674, 1100, 4, "#fff")
		for (const x of [430, 800, 1150]) {
			P(`M${x - 60} 724H${x + 60}L${x + 74} 762H${x - 74}Z`, "#bdbdbd")
			RR(x - 55, 672, 110, 54, 4, "#0a0a0a")
			S(`M${x - 55} 672H${x + 55}`, "#fff", 2)
		}
		for (let i = 0; i < 5; i++) {
			const l = i % 2,
				x = 240 + i * 280,
				y = l ? 760 : 738,
				sh = [42, 16, 60, 20, 34][i]
			P(
				`M${x - 104} ${y + 140}C${x - 100} ${y + 30} ${x - 60} ${y + 4} ${x} ${y}C${x + 60} ${y + 4} ${x + 100} ${y + 30} ${x + 104} ${y + 140}V1000H${x - 104}Z`,
				lin(x - 104, 0, x + 104, 0, v(sh! + 30), v(sh! * 0.4))
			)
			S(
				`M${x - 102} ${y + 110}C${x - 96} ${y + 30} ${x - 60} ${y + 5} ${x - 16} ${y + 1}`,
				v(255, 0.75),
				2.4
			)
			R(x - 16, y - 30, 32, 36, "#8a8a8a")
			C(x, y - 68, 47, "#0b0b0b", 54)
			if (l)
				P(
					`M${x - 47} ${y - 70}C${x - 60} ${y} ${x - 40} ${y + 30} ${x} ${y + 34}C${x + 40} ${y + 30} ${x + 60} ${y} ${x + 47} ${y - 70}Z`,
					"#0b0b0b"
				)
			else {
				C(x - 46, y - 58, 8, "#b5b5b5", 13)
				C(x + 46, y - 58, 8, "#6e6e6e", 13)
			}
			S(
				once(`hair${i}`, () => {
					const p = new Path2D()
					for (let k = 0; k < 13; k++) {
						const o = k - 6
						p.moveTo(x + o * 3, y - 119)
						p.quadraticCurveTo(
							x + o * 9.4,
							y - 92,
							x + o * (l ? 8 : 7.4),
							y + (l ? 14 - Math.abs(o) * 3 : -26)
						)
					}
					return p
				}),
				v(255, 0.2),
				1.2
			)
		}
	}
	const scenes = [screen, city, team, phone],
		holes = (
			[
				[600, 324, 400],
				[740, 416, 120],
				[600, 340, 400],
			] as const
		).map(([x, y, w]) => ({ x, y, w, k: w / W })),
		last = holes.length
	let teamPic: HTMLCanvasElement | null = null
	function still(i: number, width: number, depth: number) {
		const picture = document.createElement("canvas")
		picture.width = width
		picture.height = (width * H) / W
		const o = g
		g = picture.getContext("2d")!
		g.scale(width / W, width / W)
		nest(i, width, depth)
		g = o
		return picture
	}
	function nest(i: number, size: number, depth: number) {
		const h = holes[i]!
		scenes[i]!(() => {
			const w = size * h.k
			if (i === 1 && w < 330 && depth < 3) {
				g.drawImage((teamPic ??= still(2, 720, 2)), h.x, h.y, h.w, (h.w * H) / W)
				return
			}
			if (w < 3 || depth > 3) {
				R(h.x, h.y, h.w, (h.w * H) / W, "#ddd")
				return
			}
			g.save()
			g.beginPath()
			g.rect(h.x, h.y, h.w, (h.w * H) / W)
			g.clip()
			g.translate(h.x, h.y)
			g.scale(h.k, h.k)
			nest(i + 1, w, depth + 1)
			g.restore()
		})
	}
	function paint(cv: HTMLCanvasElement, t: number, ms = 0) {
		clock = ms
		const area = cv.clientWidth * cv.clientHeight,
			d = Math.min(
				devicePixelRatio || 1,
				2,
				Math.sqrt((world.isLight ? FEWEST_PIXELS : MOST_PIXELS) / Math.max(1, area))
			),
			w = Math.round(cv.clientWidth * d),
			h = Math.round(cv.clientHeight * d)
		if (!w || !h) return
		if (cv.width !== w || cv.height !== h) {
			cv.width = w
			cv.height = h
		}
		g = cv.getContext("2d", { alpha: false })!
		g.setTransform(1, 0, 0, 1, 0, 0)
		typed = 1
		const i = Math.min(last, Math.floor(t)),
			f = t - i,
			s0 = Math.max(w / W, h / H)
		g.translate(w / 2 - (W / 2) * s0, h / 2 - (H / 2) * s0)
		g.scale(s0, s0)
		if (i === last) {
			phone()
			return
		}
		const p = holes[i]!,
			z = p.k ** -f,
			cx = p.x / (1 - p.k),
			cy = p.y / (1 - p.k)
		g.translate(cx, cy)
		g.scale(z, z)
		g.translate(-cx, -cy)
		nest(i, W * s0 * z, 0)
	}
	/* the same first drawing, shown on the 3D monitor */
	let inner: HTMLCanvasElement | null = null
	function monitor(c: HTMLCanvasElement, amount: number, blink: boolean, ms = 0) {
		clock = ms
		const view = (inner ??= still(1, 800, 1))
		g = c.getContext("2d")!
		const sharpness = c.width / 1712
		g.setTransform(sharpness, 0, 0, sharpness, 0, 0)
		R(0, 0, 1712, 1000, "#0c0e16")
		R(0, 0, 1712, 62, "#151826")
		g.translate(56, 0)
		typed = amount
		caret = blink
		screen(() => g.drawImage(view, 600, 324, 400, 250))
	}
	/** Load the wall photos and draw every scene once, unseen, so the first scroll finds them ready. */
	const prepare = () => {
		SLOTS.forEach(([, , , , names]) => names.forEach(shot))
		for (let i = 0; i <= last && !world.isLight; i++) {
			world.after(900 + i * 250, () => {
				if (world.zt === -1) paint(world.zoom, i)
			})
		}
	}
	let markReady = () => {}
	const ready = new Promise<void>(resolve => (markReady = resolve))
	const redraw = async () => {
		await document.fonts.ready
		await world.nextFrame()
		still(3, 320, 3)
		await world.nextFrame()
		teamPic = still(2, 720, 2)
		await world.nextFrame()
		inner = still(1, 800, 1)
		world.drawn = ""
		world.zt = -1
		markReady()
	}
	return { paint, monitor, prepare, ready }
}
