import { clamp, type World } from "./world"

type Plan = {
	W: number
	H: number
	far: number
	r0: number
	R: (t: number) => number
	K: (r: number) => number
}

/** Menu links open a ring of sparks with the section waiting inside, then leave you on that section. */
export function createPortal(world: World) {
	const root = document.documentElement
	let busy = false
	const fx = world.byId<HTMLCanvasElement>("ring"),
		q2 = fx.getContext("2d")!,
		wait = world.wait,
		D = 1750,
		TAU = Math.PI * 2
	const land = (t: HTMLElement, id: string, push: boolean) => {
		if (push) history.pushState(null, "", `#${id}`)
		t.scrollIntoView({ behavior: "instant", block: "start" })
		t.tabIndex = -1
		t.focus({ preventScroll: true })
	}
	const ready = (t: HTMLElement) =>
		Promise.race([
			wait(220),
			Promise.all(
				[...t.querySelectorAll("img")].slice(0, 3).map(i => {
					i.loading = "eager"
					return i.decode().catch(() => {})
				})
			),
		])
	const smooth = (q: number) => q * q * q * (q * (q * 6 - 15) + 10)
	/* one shape for everything: the radius of the opening at time t */
	const plan = (): Plan => {
		const W = innerWidth,
			H = innerHeight,
			m = Math.min(W, H) * 0.485,
			far = Math.hypot(W, H) / 2 + 70,
			r0 = m * (W < 700 ? 0.66 : 0.56),
			um = far / m
		const R = (t: number) => {
			const o = clamp(t / 640),
				z = smooth(clamp((t - 600) / (D - 600)))
			return r0 * (1 - Math.pow(1 - o, 3)) * (1 + 0.05 * Math.sin(o * Math.PI)) + (far - r0) * z
		}
		const K = (r: number) => {
			const u = Math.max(r, r0) / m
			return u < 1
				? u
				: 1 + (u - 1) * Math.exp(-4 * (u - 1)) * (1 - ((Math.min(u, um) - 1) / (um - 1)) ** 2)
		}
		return { W, H, far, r0, R, K }
	}
	/* sparks: thrown off along the spin, slowed by air, pulled down, drawn as short streaks in a few batches */
	function sparks(p: Plan, now: () => number) {
		const { W, H, r0 } = p,
			d = Math.min(devicePixelRatio || 1, 1.5, 1700 / Math.max(W, H)),
			MAX = W < 700 ? 1000 : 2000,
			ARCS = W < 700 ? 110 : 170,
			X = new Float32Array(MAX),
			Y = new Float32Array(MAX),
			VX = new Float32Array(MAX),
			VY = new Float32Array(MAX),
			L = new Float32Array(MAX),
			F = new Float32Array(MAX),
			S = new Float32Array(MAX)
		fx.width = Math.round(W * d)
		fx.height = Math.round(H * d)
		fx.hidden = false
		let next = 0,
			last = performance.now(),
			spin = 0,
			due = 0,
			alive = true,
			load = 1,
			slow = 0,
			oldR = 0

		const cx = W / 2,
			cy = H / 2,
			u = Math.min(1.25, r0 / 210),
			jag = Float32Array.from({ length: 192 }, () => Math.random())
		const frame = (n: number) => {
			if (!alive) return
			world.frame(frame)
			const raw = n - last
			last = n
			const dt = Math.min(0.034, Math.max(0.001, raw / 1000))
			if (raw > 26 && raw < 200 && ++slow > 5) {
				load = Math.max(0.45, load * 0.8)
				slow = 0
			}
			const t = now(),
				r = Math.max(2, p.R(t)),
				grow = Math.max(0, Math.min(2600, (r - oldR) / dt))
			oldR = r
			spin -= dt * (9.5 - 4 * clamp((t - 600) / 700))
			const fade = 1 - clamp((t - D + 260) / 260),
				live = t < D - 120
			due += live
				? dt *
					(W < 700 ? 1900 : 3800) *
					load *
					(0.55 + 0.45 * clamp(t / 300)) *
					Math.min(1.5, 0.6 + (0.5 * r) / r0)
				: 0
			while (due >= 1) {
				due--
				const i = (next = (next + 1) % MAX),
					h = Math.random(),
					a =
						h < 0.72
							? spin + (Math.floor(Math.random() * 4) * TAU) / 4 + Math.pow(Math.random(), 2) * 1.35
							: Math.random() * TAU,
					ca = Math.cos(a),
					sa = Math.sin(a),
					v = (240 + Math.pow(Math.random(), 2.2) * 980) * u,
					o = (-20 + Math.pow(Math.random(), 1.6) * 250) * u + grow * 0.55,
					rr = r + (Math.random() - 0.5) * 7
				X[i] = cx + ca * rr
				Y[i] = cy + sa * rr
				VX[i] = sa * v + ca * o
				VY[i] = -ca * v + sa * o
				F[i] = L[i] = 0.2 + Math.pow(Math.random(), 1.8) * 0.6
				S[i] = Math.random()
			}
			q2.setTransform(d, 0, 0, d, 0, 0)
			q2.globalCompositeOperation = "source-over"
			q2.clearRect(0, 0, W, H)
			if (live) {
				/* a dark burnt edge, so the sparks read over bright pages too */
				const b = Math.min(64, 16 + r * 0.13),
					g = q2.createRadialGradient(cx, cy, Math.max(0, r - b), cx, cy, r + b * 0.7)
				g.addColorStop(0, "rgba(8,8,8,0)")
				g.addColorStop(0.5, "rgba(8,8,8,.8)")
				g.addColorStop(0.62, "rgba(8,8,8,.62)")
				g.addColorStop(1, "rgba(8,8,8,0)")
				q2.fillStyle = g
				q2.beginPath()
				q2.arc(cx, cy, r + b * 0.7, 0, TAU)
				q2.arc(cx, cy, Math.max(0, r - b), 0, TAU, true)
				q2.fill()
				q2.globalCompositeOperation = "lighter"
				const w = 34 + r * 0.1,
					h = q2.createRadialGradient(cx, cy, Math.max(0, r - w * 0.45), cx, cy, r + w)
				h.addColorStop(0, "rgba(255,255,255,0)")
				h.addColorStop(0.31, "rgba(255,255,255,.34)")
				h.addColorStop(0.5, "rgba(255,255,255,.12)")
				h.addColorStop(1, "rgba(255,255,255,0)")
				q2.fillStyle = h
				q2.beginPath()
				q2.arc(cx, cy, r + w, 0, TAU)
				q2.arc(cx, cy, Math.max(0, r - w * 0.45), 0, TAU, true)
				q2.fill()
				/* the burning rope: a smooth thin core, then hundreds of curved streaks racing round it at different speeds */
				q2.lineCap = "round"
				for (const [w, al] of [
					[9, 0.1],
					[4.5, 0.22],
					[1.8, 0.75],
				] as const) {
					q2.beginPath()
					q2.arc(cx, cy, r, 0, TAU)
					q2.strokeStyle = `rgba(255,255,255,${al})`
					q2.lineWidth = w * u
					q2.stroke()
				}
				for (let k = 0; k < 4; k++) {
					q2.beginPath()
					for (let e = k; e < ARCS; e += 4) {
						const y = jag[(e * 3) % 192],
							l = jag[(e * 3 + 1) % 192],
							o = jag[(e * 3 + 2) % 192],
							a = spin * (0.75 + 0.6 * y!) + e * 2.39996,
							rr = Math.max(
								1,
								r + (o! * o! * 30 - 5 + 3 * Math.sin(n / 90 + e)) * u * (0.7 + (0.3 * r) / r0)
							),
							len = 0.12 + l! * l! * 0.75
						q2.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr)
						q2.arc(cx, cy, rr, a, a + len)
					}
					q2.strokeStyle = `rgba(255,255,255,${[0.95, 0.6, 0.4, 0.22][k]})`
					q2.lineWidth = [1.3, 1.1, 1.9, 3][k]! * u
					q2.stroke()
				}
			}
			q2.globalCompositeOperation = "lighter"
			q2.lineCap = "round"
			const drag = Math.pow(0.2, dt),
				G = 620 * u * dt
			const B: number[][] = [[], [], [], [], [], []]
			for (let i = 0; i < MAX; i++) {
				if (L[i]! <= 0) continue
				L[i]! -= dt
				if (L[i]! <= 0) continue
				VX[i]! *= drag
				VY[i] = VY[i]! * drag + G
				X[i]! += VX[i]! * dt
				Y[i]! += VY[i]! * dt
				const f = L[i]! / F[i]!
				B[(f > 0.6 ? 0 : f > 0.28 ? 1 : 2) + (S[i]! > 0.72 ? 3 : 0)]!.push(i)
			}
			B.forEach((l, k) => {
				if (!l.length) return
				q2.beginPath()
				const len = 0.04 + (k > 2 ? 0.014 : 0)
				for (const i of l) {
					q2.moveTo(X[i]!, Y[i]!)
					q2.lineTo(X[i]! - VX[i]! * len, Y[i]! - VY[i]! * len)
				}
				q2.strokeStyle = `rgba(255,255,255,${[1, 0.72, 0.34][k % 3]! * fade})`
				q2.lineWidth = (k > 2 ? 1.7 : 0.95) * (k % 3 === 2 ? 0.75 : 1)
				q2.stroke()
			})
		}
		world.frame(frame)
		return () => {
			alive = false
			fx.hidden = true
			fx.width = fx.height = 1
		}
	}
	const travel = async (id: string) => {
		const t = world.find(id)
		if (!t || busy) return
		if (world.still) {
			land(t, id, true)
			return
		}
		busy = true
		let end = () => {}
		world.whoosh()
		try {
			if (document.startViewTransition) {
				const p = plan()
				let an: Animation | null = null,
					t1 = 0
				const v = document.startViewTransition(async () => {
					land(t, id, true)
					end = sparks(p, () =>
						an ? (t1 ? D + performance.now() - t1 : Number(an.currentTime) || 0) : 0
					)
					await ready(t)
				})
				await v.ready
				const go = (e: string, k: Keyframe[]) =>
						root.animate(k, { duration: D, fill: "both", easing: "linear", pseudoElement: e }),
					A: Keyframe[] = [],
					B: Keyframe[] = [],
					N = 90
				for (let i = 0; i <= N; i++) {
					const x = (i / N) * D,
						r = p.R(x),
						k = p.K(r),
						z = clamp((r - p.r0) / (p.far - p.r0)),
						o = clamp(x / 420)
					A.push({
						transform: `scale(${1 + 0.05 * smooth(clamp(x / 900)) + 0.6 * z})`,
						opacity: 1 - 0.5 * o - 0.4 * z,
					})
					B.push({ clipPath: `circle(${r / k}px at 50% 50%)`, transform: `scale(${k})` })
				}
				go("::view-transition-old(root)", A)
				an = go("::view-transition-new(root)", B)
				await v.finished
				t1 = performance.now()
				await wait(260)
			} else {
				const p = plan(),
					c = world.byId("hole"),
					t0 = performance.now()
				void ready(t)
				end = sparks(p, () => performance.now() - t0)
				c.hidden = false
				const N = 60
				await c.animate(
					Array.from({ length: N + 1 }, (_, i) => ({
						transform: `translate(-50%,-50%) scale(${p.R((i / N) * D) / 50})`,
					})),
					{ duration: D, easing: "linear", fill: "forwards" }
				).finished
				land(t, id, true)
				await ready(t)
				await c.animate([{ opacity: 1 }, { opacity: 0 }], {
					duration: 380,
					easing: "ease-out",
					fill: "forwards",
				}).finished
				c.getAnimations().forEach(a => a.cancel())
				c.hidden = true
			}
		} catch {
			land(t, id, false)
		}
		end()
		busy = false
	}
	world.portal = id => void travel(id)
	const link = (e: Event) => {
		const a = e.target instanceof Element ? e.target.closest('a[href^="#"]') : null,
			id = a && a.getAttribute("href")!.slice(1)
		return id && world.find(id) ? id : null
	}
	for (const n of ["pointerover", "pointerdown", "focusin"])
		document.addEventListener(
			n,
			e => {
				const id = link(e)
				if (id) void ready(world.byId(id))
			},
			{ signal: world.signal, passive: true }
		)
	document.addEventListener(
		"click",
		e => {
			const id = link(e)
			if (!id || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)
				return
			e.preventDefault()
			world.portal(id)
		},
		{ signal: world.signal }
	)
}
