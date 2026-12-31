import * as T from "three"

import { loadBitmap, loadGzippedAsset } from "@/core/lib/static-asset"
import { env } from "@/env"

import { createCloudSky } from "./cloud-sky"
import { HELMET_AT, makeDoomCostume } from "./doom-costume"
import { type createDrawings } from "./drawings"
import { DUST_FRAGMENT, DUST_VERTEX, EARTH_FRAGMENT, EARTH_VERTEX } from "./earth-shaders"
import { createTree } from "./new-tree"
import { clockText } from "./new-year"
import { findBlanket, PAINT_LIGHT, paintVertices } from "./room-paint"
import { stars, type Point } from "./stars"
import { asset, clamp, ease, isFestive, mix, ROOM, type World } from "./world"

const FIREWORKS = ["255,84,84", "255,196,64", "72,216,196", "120,150,255", "255,128,210"]
const BACKGROUND = 0x070707
const MORNING = new T.Color(0xcfe6f5)
const MIDNIGHT = new T.Color(0x0b1026)
const MOONLIGHT = new T.Color(0x86a4e8)
const SUNLIGHT = new T.Color(0xffd08a)
const EVENING = new T.Color(0xff8a3c)
const MORNING_LIGHT =
	"diffuseColor.rgb = mix(diffuseColor.rgb, pow(diffuseColor.rgb, vec3(.52)) * 1.06, day);"
const CLEAN_BED =
	"vec2 b = abs(at.xy - vec2(1.5, .9)); float clean = fresh * step(.5, at.z) * step(at.z, 1.) * (1. - smoothstep(.6, .75, b.x)) * (1. - smoothstep(.6, .75, b.y)); diffuseColor.rgb = mix(diffuseColor.rgb, max(diffuseColor.rgb, vec3(mix(.2, .5, day))), clean);\n"

/** Meshes in room-3.bin: indices count back from the newest vertex, vertices hold steps, both in byte planes. */
const MESHES = {
	ground: { start: 0, indices: 6, vertices: 4, file: "ground.jpg" },
	shell: { start: 58, indices: 42534, vertices: 15409, file: "shell" },
	desk: { start: 281750, indices: 74232, vertices: 23130, file: "desk" },
	soft: { start: 735746, indices: 512481, vertices: 98192, file: "soft" },
} as const

type Packed = (typeof MESHES)[keyof typeof MESHES]

function unpackIndex(bytes: Uint8Array, { start, indices }: Packed) {
	const index = new Uint32Array(indices)
	let newest = 0
	for (let i = 0; i < indices; i++) {
		const at = start + i
		const back = bytes[at]! | (bytes[at + indices]! << 8) | (bytes[at + indices * 2]! << 16)
		index[i] = newest - back
		if (back === 0) newest++
	}
	return index
}

function unpackValues(bytes: Uint8Array, { start, indices, vertices }: Packed, k: number) {
	const values = new Uint16Array(vertices)
	const from = start + indices * 3 + k * vertices * 2
	let value = 0
	for (let i = 0; i < vertices; i++) {
		const step = bytes[from + i]! | (bytes[from + vertices + i]! << 8)
		value += (step >> 1) ^ -(step & 1)
		values[i] = value
	}
	return values
}

type Spark = {
	x: number
	y: number
	vx: number
	vy: number
	l: number
	d: number
	s: number
	c?: string
}
type Rocket = {
	x: number
	y: number
	vx: number
	vy: number
	t: number
	v: number
	s: number
	big: boolean
}
type Floating = {
	o: T.Object3D
	z: number
	a: number
	s: number
	p: number
	r: number
	line?: T.Line
	q?: number
}

type RoomOptions = {
	geometry: Promise<ArrayBuffer>
	drawings: ReturnType<typeof createDrawings>
	onReady: () => void
	onFail: (error: unknown) => void
}

/** The 3D room, and the seasonal decorations in it. */
export async function createRoom(
	world: World,
	{ geometry, drawings, onReady, onFail }: RoomOptions
) {
	const { newYear } = world
	const linen = { value: 0 }
	const fresh = { value: 0 }
	const day = { value: 0 }
	const oldWorld: T.Object3D[] = []
	const newWorld: T.Object3D[] = []
	const ofOldWorld = <O extends T.Object3D>(o: O) => {
		o.visible = !newYear.reborn
		oldWorld.push(o)
		return o
	}
	const ofNewWorld = <O extends T.Object3D>(o: O) => {
		o.visible = newYear.reborn
		newWorld.push(o)
		return o
	}
	let tickRoom = (_time: number, _t: number) => {}
	const sc = document.createElement("canvas")
	const sharpness = world.isLight ? 0.5 : 1
	sc.width = 1712 * sharpness
	sc.height = 1000 * sharpness
	function drawScreen(t: number, time: number) {
		const full = world.still || t > 1.05,
			a = full ? 1 : 0.3 + 0.7 * ((time / 26000) % 1),
			key = full
				? world.still
					? "full"
					: `f${Math.floor(time / 110)}`
				: String(Math.floor(time / 90))
		if (key === world.drawn) return false
		world.drawn = key
		drawings.monitor(sc, a, Math.floor(time / 530) % 2 > 0, world.still ? 600 : time)
		return true
	}

	const gl = new T.WebGLRenderer({
		canvas: world.canvas,
		antialias: !world.isLight,
		powerPreference: "high-performance",
	})
	gl.debug.checkShaderErrors = env.NODE_ENV !== "production"
	gl.setClearColor(BACKGROUND)
	gl.setPixelRatio(world.isLight ? 0.6 : Math.min(devicePixelRatio || 1, 2))
	gl.toneMapping = T.NoToneMapping
	const scene = new T.Scene(),
		cam = new T.PerspectiveCamera(20, 1, 0.05, 80)
	cam.up.set(0, 0, 1)
	world.onEnd(() => {
		scene.traverse(o => {
			if (
				!(
					o instanceof T.Mesh ||
					o instanceof T.Points ||
					o instanceof T.Line ||
					o instanceof T.Sprite
				)
			)
				return
			const { geometry: shape, material } = o as {
				geometry: T.BufferGeometry
				material: T.MeshBasicMaterial
			}
			shape.dispose()
			;(material.map as T.Texture | null | undefined)?.dispose()
			material.dispose()
		})
		gl.dispose()
	})
	const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
		small =
			world.isLight ||
			Math.max(screen.width, screen.height) * Math.min(devicePixelRatio || 1, 3) < 1500 ||
			Math.min(screen.width, screen.height) < 700 ||
			gl.capabilities.maxTextureSize < 4096
	const names = ["ground", "shell", "desk", "soft"] as const
	let got = 0
	const step = () => {
		got++
		world.bar.style.transform = `scaleX(${got / names.length})`
		if (got === names.length) open().catch(onFail)
	}
	let drawnAt = 0
	let markDecorated = () => {}
	const decorated = new Promise<void>(resolve => (markDecorated = resolve))
	const decorate = async () => {
		await world.nextFrame()
		await addCostume()
		const maps = new Set<T.Texture>()
		scene.traverse(o => {
			const { map } = ((o as T.Mesh).material ?? {}) as T.MeshBasicMaterial
			if (map) maps.add(map)
		})
		await world.nextFrame()
		if (!world.isLight) await gl.compileAsync(scene, cam)
		const isSmall = ({ image }: T.Texture) => (image as HTMLCanvasElement).width <= 512
		await world.nextFrame()
		for (const map of maps) if (isSmall(map)) gl.initTexture(map)
		for (const map of maps) if (!isSmall(map)) await upload(map)
		await drawings.ready
		await world.nextFrame()
		drawnAt = performance.now()
		drawScreen(0, drawnAt)
		st.needsUpdate = true
		await upload(st)
		markDecorated()
	}
	const open = async () => {
		await decorated
		size()
		if (!world.still) world.bar.style.transform = "scaleX(0)"
		await world.nextFrame()
		if (!world.isLight) await gl.compileAsync(scene, cam)
		await world.nextFrame()
		const show = () => {
			world.canvas.classList.add("up")
			onReady()
		}
		warmUp(show)
	}
	/** The whole first frame at once would block the page, so its parts go one by one. */
	const warmUp = (done: () => void) => {
		const parts = scene.children.filter(o => o.visible)
		parts.forEach(o => (o.visible = false))
		const context = gl.getContext() as WebGL2RenderingContext
		// Hidden drawing only queues up, and showing the room would wait for all of it at once.
		const whenDrawn = (then: () => void) => {
			const fence = context.fenceSync(context.SYNC_GPU_COMMANDS_COMPLETE, 0)
			context.flush()
			const poll = () => {
				const isDrawn =
					!fence || context.getSyncParameter(fence, context.SYNC_STATUS) === context.SIGNALED
				if (!isDrawn) return world.frame(poll)
				context.deleteSync(fence)
				then()
			}
			world.frame(poll)
		}
		let index = 0
		const next = () => {
			if (index >= parts.length) {
				parts.forEach(o => (o.visible = true))
				world.frame(() => {
					render(0, drawnAt)
					whenDrawn(done)
				})
				return
			}
			const batch = parts.slice(index, index + (world.isLight ? 6 : 18))
			index += batch.length
			batch.forEach(o => (o.visible = true))
			gl.render(scene, cam)
			batch.forEach(o => (o.visible = false))
			whenDrawn(next)
		}
		// Points the camera at the room, or every part would be culled.
		world.frame(() => {
			render(0, drawnAt)
			whenDrawn(next)
		})
	}
	const upload = async (t: T.Texture) => {
		await world.nextFrame()
		gl.initTexture(t)
	}
	const loadMap = async (name: string) => {
		const image = await loadBitmap(
			asset(name),
			world.signal,
			world.isLight && name !== "ground.jpg" ? 1024 : undefined
		)
		world.onEnd(() => image.close())
		const t = new T.Texture(image)
		t.flipY = false
		t.needsUpdate = true
		t.colorSpace = T.SRGBColorSpace
		t.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy())
		if (world.isLight) {
			t.anisotropy = 1
			t.generateMipmaps = false
			t.minFilter = T.LinearFilter
		}
		await upload(t)
		return t
	}
	const paints = loadGzippedAsset(asset("room-paint-2.bin.gz"), world.signal)
	paints.catch(() => {})
	const loadMesh = async (n: (typeof names)[number]) => {
		const mesh = MESHES[n]
		const map = loadMap(n === "ground" ? mesh.file : `${mesh.file}${small ? "-s" : ""}.webp`)
		const [t, buffer] = await Promise.all([map, geometry])
		await world.nextFrame()
		const bytes = new Uint8Array(buffer),
			index = unpackIndex(bytes, mesh),
			c = mesh.vertices,
			p = new Float32Array(c * 3),
			uv = new Float32Array(c * 2)
		await world.nextFrame()
		for (let k = 0; k < 3; k++) {
			const v = unpackValues(bytes, mesh, k)
			for (let i = 0; i < c; i++)
				p[i * 3 + k] = n === "ground" ? v[i]! / 1000 - 12 : (v[i]! - 12000) / 2000
		}
		await world.nextFrame()
		const across = unpackValues(bytes, mesh, 3),
			down = unpackValues(bytes, mesh, 4)
		for (let i = 0; i < c; i++) {
			uv[i * 2] = across[i]! / 65535
			uv[i * 2 + 1] = 1 - down[i]! / 65535
		}
		const g = new T.BufferGeometry()
		g.setAttribute("position", new T.BufferAttribute(p, 3))
		g.setAttribute("uv", new T.BufferAttribute(uv, 2))
		g.setIndex(new T.BufferAttribute(index, 1))
		if (n !== "ground") {
			const from = { shell: 0, desk: 15409, soft: 38539 }[n]
			const parts = new Uint8Array(await paints, from, c)
			g.setAttribute("color", new T.BufferAttribute(paintVertices(parts), 3))
			g.setAttribute("cover", new T.BufferAttribute(findBlanket(parts), 1))
		}
		const material = new T.MeshBasicMaterial({
			map: t,
			side: T.DoubleSide,
			vertexColors: n !== "ground",
		})
		material.customProgramCacheKey = () => n
		material.onBeforeCompile = shader => {
			shader.uniforms.day = day
			shader.uniforms.fresh = fresh
			shader.uniforms.linen = linen
			shader.vertexShader = `attribute float cover;varying float blanket;varying vec3 at;\n${shader.vertexShader.replace(
				"#include <begin_vertex>",
				"#include <begin_vertex>\nat = position; blanket = cover;"
			)}`
			const fragment = shader.fragmentShader
				.replace(
					"#include <map_fragment>",
					`#include <map_fragment>\n${n === "soft" ? CLEAN_BED : ""}${MORNING_LIGHT}`
				)
				.replace("#include <color_fragment>", n === "ground" ? "" : PAINT_LIGHT)
			shader.fragmentShader = `uniform float day,fresh,linen;varying float blanket;varying vec3 at;\n${fragment}`
		}
		const M = new T.Mesh(g, material)
		if (n === "ground") {
			M.renderOrder = -10
			ofOldWorld(M)
		}
		scene.add(M)
		step()
	}
	for (const n of names) loadMesh(n).catch(onFail)
	const quad = (
		a: [number, number, number],
		b: [number, number, number],
		c: [number, number, number],
		d: [number, number, number],
		mat: T.Material
	) => {
		const g = new T.BufferGeometry()
		g.setAttribute("position", new T.Float32BufferAttribute([...a, ...b, ...c, ...d], 3))
		g.setAttribute("uv", new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2))
		g.setIndex([0, 1, 2, 0, 2, 3])
		const o = new T.Mesh(g, mat)
		scene.add(o)
		return o
	}
	/* the PLX logo in the frame above the bed */
	const lc = document.createElement("canvas")
	lc.width = 512
	lc.height = 662
	{
		const q = lc.getContext("2d"),
			f = q!.createLinearGradient(0, 0, 512, 662)
		f.addColorStop(0, "#c4c4c4")
		f.addColorStop(1, "#dcdcdc")
		q!.fillStyle = f
		q!.fillRect(0, 0, 512, 662)
		q!.translate(96, 145)
		q!.scale(0.395, 0.395)
		q!.fillStyle = "#0c0c0c"
		q!.fill(world.logo, "evenodd")
	}
	const lt = new T.CanvasTexture(lc)
	lt.colorSpace = T.SRGBColorSpace
	lt.anisotropy = 8
	quad(
		[0.036, 0.56, 1.41],
		[0.036, 1.24, 1.41],
		[0.036, 1.24, 2.29],
		[0.036, 0.56, 2.29],
		new T.MeshBasicMaterial({ map: lt })
	)
	/* stars and constellations around the room */
	{
		const sky = stars(
				210,
				(a, b) => [a * 25 - 10, b * 25 - 10],
				p => p[0] > -0.7 && p[0] < 5.7 && p[1] > -0.7 && p[1] < 5.7,
				13,
				2.3
			),
			geo = (a: Point[]) => {
				const q = new T.BufferGeometry()
				q.setAttribute(
					"position",
					new T.Float32BufferAttribute(
						a.flatMap(p => [p[0], p[1], -0.17]),
						3
					)
				)
				return q
			},
			d = Math.min(devicePixelRatio || 1, 2)
		;[0, 1, 2].forEach(k =>
			scene.add(
				new T.Points(
					geo(sky.pts.filter((p, i) => i % 3 === k)),
					new T.PointsMaterial({
						color: 0xffffff,
						size: (1.5 + k) * d,
						sizeAttenuation: false,
						transparent: true,
						opacity: 0.45 + k * 0.2,
						depthWrite: false,
					})
				)
			)
		)
		scene.add(
			new T.LineSegments(
				geo(sky.lines.flat()),
				new T.LineBasicMaterial({
					color: 0xffffff,
					transparent: true,
					opacity: 0.26,
					depthWrite: false,
				})
			)
		)
	}
	/* ---- New Year: shown from midnight to 15 January, then the room goes back to normal ---- */
	const now = new Date(),
		fest = isFestive(now),
		year = String(now.getFullYear() + (now.getMonth() === 11 ? 1 : 0))
	const canvas = (w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] => {
			const c = document.createElement("canvas")
			c.width = w
			c.height = h
			return [c, c.getContext("2d")!]
		},
		tex = (c: HTMLCanvasElement) => {
			const t = new T.CanvasTexture(c)
			t.colorSpace = T.SRGBColorSpace
			t.anisotropy = 8
			return t
		}
	const soft = (() => {
		const [c, q] = canvas(64, 64),
			f = q.createRadialGradient(32, 32, 0, 32, 32, 32)
		f.addColorStop(0, "#fff")
		f.addColorStop(0.25, "rgba(255,255,255,.55)")
		f.addColorStop(1, "rgba(255,255,255,0)")
		q.fillStyle = f
		q.fillRect(0, 0, 64, 64)
		return tex(c)
	})()
	const rnd = (a = 1, b = 0) => b + Math.random() * (a - b),
		seed = (n: number) => {
			const s = Math.sin(n * 91.7 + 4.1) * 43758.5453
			return s - Math.floor(s)
		}
	await world.nextFrame()
	/* window: a city by the bay */
	const VW = 776,
		VH = 596,
		SEA = 430,
		[view, vg] = canvas(VW, VH),
		[town, tg] = canvas(VW, VH),
		[back, bg] = canvas(VW, VH),
		[fx, fg] = canvas(VW, VH)
	{
		const f = bg.createLinearGradient(0, 0, 0, SEA)
		f.addColorStop(0, "#060a20")
		f.addColorStop(0.6, "#1c2558")
		f.addColorStop(1, "#c0603c")
		bg.fillStyle = f
		bg.fillRect(0, 0, VW, SEA)
		for (let i = 0; i < 90; i++) {
			bg.fillStyle = `rgba(255,255,255,${0.2 + seed(i) * 0.7})`
			const s = 0.8 + seed(i + 50) * 1.8
			bg.fillRect(seed(i + 9) * VW, seed(i + 20) * 250, s, s)
		}
		for (const [, lo, hi, col, lit, sd] of [
			[26, 60, 120, "#3c4270", 0.25, 1],
			[19, 70, 190, "#1a1f45", 0.55, 60],
			[13, 40, 150, "#090c20", 0.95, 120],
		] as const) {
			let x = -20
			for (let i = 0; x < VW; i++) {
				const w = 26 + seed(i + sd) * 34,
					h = lo + seed(i * 3 + sd) * (hi - lo)
				tg.fillStyle = col
				tg.fillRect(x, SEA - h, w, h)
				if (i % 4 === 1) tg.fillRect(x + w / 2 - 1, SEA - h - 26, 2, 26)
				tg.fillStyle = `rgba(255,208,122,${lit})`
				for (let a = 5; a < w - 6; a += 8)
					for (let b = 8; b < h - 6; b += 11)
						if (seed(a * 3 + b * 7 + i + sd) > 0.62) tg.fillRect(x + a, SEA - h + b, 3.4, 5)
				x += w + 3
			}
		}
		const s = bg.createLinearGradient(0, SEA, 0, VH)
		s.addColorStop(0, "#6b4550")
		s.addColorStop(0.2, "#172046")
		s.addColorStop(1, "#070b1e")
		bg.fillStyle = s
		bg.fillRect(0, SEA, VW, VH - SEA)
		for (let i = 0; i < 230; i++) {
			const y = SEA + 3 + seed(i) * seed(i + 7) * (VH - SEA),
				l = 6 + seed(i + 3) * 44
			bg.fillStyle = `rgba(255,255,255,${0.08 + seed(i + 5) * 0.34})`
			bg.fillRect(seed(i + 11) * VW, y, l, 1.4)
		}
	}
	const [morning, mg] = canvas(VW, VH)
	{
		const f = mg.createLinearGradient(0, 0, 0, SEA)
		f.addColorStop(0, "#4f9fe0")
		f.addColorStop(1, "#ffdfb0")
		mg.fillStyle = f
		mg.fillRect(0, 0, VW, SEA)
		const sun = mg.createRadialGradient(VW * 0.62, SEA - 70, 40, VW * 0.62, SEA - 70, 330)
		sun.addColorStop(0, "#fff")
		sun.addColorStop(0.08, "rgba(255,255,255,.85)")
		sun.addColorStop(1, "rgba(255,255,255,0)")
		mg.fillStyle = sun
		mg.fillRect(0, 0, VW, SEA)
		const sea = mg.createLinearGradient(0, SEA, 0, VH)
		sea.addColorStop(0, "#a8dcea")
		sea.addColorStop(1, "#2f86b0")
		mg.fillStyle = sea
		mg.fillRect(0, SEA, VW, VH - SEA)
		for (let i = 0; i < 230; i++) {
			mg.fillStyle = `rgba(255,255,255,${0.2 + seed(i + 5) * 0.6})`
			mg.fillRect(seed(i + 11) * VW, SEA + 3 + seed(i) * (VH - SEA), 6 + seed(i + 3) * 44, 1.6)
		}
		mg.globalAlpha = 0.62
		mg.drawImage(town, 0, 0)
		mg.globalAlpha = 1
	}
	const vt = tex(view)
	quad(
		[1.13, 5.075, 0.98],
		[3.07, 5.075, 0.98],
		[3.07, 5.075, 2.47],
		[1.13, 5.075, 2.47],
		new T.MeshBasicMaterial({ map: vt })
	)
	let sparks: Spark[] = [],
		rockets: Rocket[] = [],
		nextFire = 0.2,
		flash = 0
	const burst = (x: number, y: number, big: boolean) => {
		const n = big ? 96 : 64,
			sp = big ? 250 : 185,
			c = FIREWORKS[Math.floor(Math.random() * FIREWORKS.length)]!,
			ring = Math.random() < 0.35,
			wil = Math.random() < 0.4
		for (let i = 0; i < n; i++) {
			const a = (i / n) * Math.PI * 2 + rnd(0.1),
				v = sp * (ring ? rnd(1, 0.92) : Math.sqrt(rnd(1, 0.04)))
			sparks.push({
				x,
				y,
				vx: Math.cos(a) * v,
				vy: Math.sin(a) * v,
				l: 1,
				d: wil ? rnd(0.5, 0.34) : rnd(0.85, 0.55),
				s: rnd(3.4, 1.8),
				c,
			})
		}
		flash = 1
		world.pop(big ? 1 : 0.7, (x / VW) * 2 - 1)
	}
	const fire = (dt: number) => {
		nextFire -= dt
		if (nextFire < 0) {
			nextFire = rnd(1.7, 0.5)
			rockets.push({
				x: rnd(VW * 0.88, VW * 0.12),
				y: SEA - 60,
				t: rnd(230, 70),
				v: rnd(430, 340),
				vx: 0,
				vy: 0,
				s: 0,
				big: false,
			})
		}
		fg.globalCompositeOperation = "destination-out"
		fg.fillStyle = `rgba(0,0,0,${1 - Math.pow(0.025, dt)})`
		fg.fillRect(0, 0, VW, VH)
		fg.globalCompositeOperation = "lighter"
		fg.lineCap = "round"
		rockets = rockets.filter(r => {
			fg.strokeStyle = "rgba(255,255,255,.8)"
			fg.lineWidth = 2.4
			fg.beginPath()
			fg.moveTo(r.x, r.y)
			r.y -= r.v * dt
			fg.lineTo(r.x, r.y)
			fg.stroke()
			if (r.y < r.t) {
				burst(r.x, r.y, Math.random() < 0.45)
				return false
			}
			return true
		})
		sparks = sparks.filter(p => {
			const x = p.x,
				y = p.y,
				k = Math.pow(0.2, dt)
			p.vx *= k
			p.vy = p.vy * k + 62 * dt
			p.x += p.vx * dt
			p.y += p.vy * dt
			p.l -= p.d * dt
			if (p.l <= 0) return false
			const a = p.l < 0.35 && Math.random() < 0.4 ? 0.15 : Math.min(1, p.l * 1.5)
			fg.strokeStyle = `rgba(${p.c ?? "255,255,255"},${a})`
			fg.lineWidth = p.s * (0.4 + p.l * 0.6)
			fg.beginPath()
			fg.moveTo(x, y)
			fg.lineTo(p.x + 0.1, p.y)
			fg.stroke()
			return true
		})
		flash *= Math.pow(0.06, dt)
	}
	const drawView = () => {
		vg.globalCompositeOperation = "source-over"
		vg.globalAlpha = 1
		const { light, glow } = world.sky
		vg.drawImage(back, 0, 0)
		if (!newYear.reborn) globe()
		vg.drawImage(town, 0, 0)
		if (newYear.reborn && light > 0) {
			vg.globalAlpha = light
			vg.drawImage(morning, 0, 0)
			vg.globalAlpha = 1
		}
		if (newYear.reborn && glow > 0) {
			vg.fillStyle = `rgba(255,120,50,${glow * 0.34})`
			vg.fillRect(0, 0, VW, VH)
		}
		if (fest || !newYear.reborn) {
			vg.globalCompositeOperation = "lighter"
			vg.fillStyle = `rgba(255,255,255,${flash * 0.1})`
			vg.fillRect(0, 0, VW, SEA)
			vg.drawImage(fx, 0, 0)
			vg.save()
			vg.beginPath()
			vg.rect(0, SEA, VW, VH - SEA)
			vg.clip()
			vg.globalAlpha = 0.5
			vg.translate(0, SEA + SEA * 0.42)
			vg.scale(1, -0.42)
			vg.drawImage(fx, 0, 0)
			vg.restore()
		}
		vt.needsUpdate = true
	}
	const pool = new T.MeshBasicMaterial({
		map: soft,
		transparent: true,
		opacity: 0,
		blending: T.AdditiveBlending,
		depthWrite: false,
	})
	quad([0.9, 2.2, 0.045], [3.7, 2.2, 0.045], [3.7, 4.7, 0.045], [0.9, 4.7, 0.045], pool)
	await world.nextFrame()
	/* chrome look for balloons and fruit, no lamps needed */
	const matcap = (lo: string, mid: string, hi: string) => {
		const [c, q] = canvas(256, 256),
			f = q.createLinearGradient(0, 0, 0, 256)
		f.addColorStop(0, hi)
		f.addColorStop(0.36, mid)
		f.addColorStop(0.52, lo)
		f.addColorStop(0.7, mid)
		f.addColorStop(1, lo)
		q.fillStyle = f
		q.fillRect(0, 0, 256, 256)
		const g = q.createRadialGradient(88, 70, 2, 88, 70, 64)
		g.addColorStop(0, "#fff")
		g.addColorStop(0.35, "rgba(255,255,255,.75)")
		g.addColorStop(1, "rgba(255,255,255,0)")
		q.fillStyle = g
		q.fillRect(0, 0, 256, 256)
		const e = q.createRadialGradient(128, 128, 92, 128, 128, 128)
		e.addColorStop(0, "rgba(0,0,0,0)")
		e.addColorStop(1, "rgba(0,0,0,.6)")
		q.fillStyle = e
		q.fillRect(0, 0, 256, 256)
		return new T.MeshMatcapMaterial({ matcap: tex(c) })
	}
	const pearl = matcap("#8e8e8e", "#d6d6d6", "#fff"),
		foil = matcap("#6e6e6e", "#dcdcdc", "#ffffff"),
		onyx = matcap("#060606", "#2c2c2c", "#6a6a6a"),
		dye = (material: T.MeshMatcapMaterial, color: number) => {
			const dyed = material.clone()
			dyed.color.set(color)
			return dyed
		},
		silver = dye(foil, 0xffffff),
		balloons = [pearl, foil, onyx],
		fruits = [dye(pearl, 0xff9a3a), dye(pearl, 0xd6303a), dye(pearl, 0x8fc93a)]
	const mesh = <M extends T.Material>(
			g: T.BufferGeometry,
			m: M,
			p: [number, number, number],
			par: T.Object3D = scene
		) => {
			const o = new T.Mesh(g, m)
			o.position.set(...p)
			par.add(o)
			return o
		},
		shade = (x: number, y: number, rx: number, ry: number, o = 0.6, z = 0.04) => {
			const m = new T.MeshBasicMaterial({
				map: soft,
				color: 0,
				transparent: true,
				opacity: o,
				depthWrite: false,
			})
			return quad(
				[x - rx, y - ry, z],
				[x + rx, y - ry, z],
				[x + rx, y + ry, z],
				[x - rx, y + ry, z],
				m
			)
		}
	const lift: Floating[] = []
	if (fest) {
		const decorations = ofNewWorld(new T.Group())
		scene.add(decorations)
		const D: Record<string, [number[], number?]> = {
			0: [[0.2, 0.72, 0.4, 0.52, 0.4, 0.22, 0.2, 0.02, 0, 0.22, 0, 0.52], 1],
			1: [[0.06, 0.58, 0.22, 0.72, 0.22, 0.02]],
			2: [[0.01, 0.55, 0.09, 0.7, 0.26, 0.72, 0.38, 0.6, 0.35, 0.42, 0.02, 0.03, 0.4, 0.03]],
			3: [[0.02, 0.68, 0.2, 0.73, 0.37, 0.58, 0.18, 0.4, 0.39, 0.2, 0.2, 0.01, 0, 0.08]],
			4: [[0.3, 0.02, 0.3, 0.72, 0.0, 0.24, 0.42, 0.24]],
			5: [[0.38, 0.71, 0.06, 0.71, 0.03, 0.42, 0.24, 0.45, 0.4, 0.24, 0.22, 0.01, 0.0, 0.08]],
			6: [[0.34, 0.7, 0.1, 0.5, 0, 0.2, 0.2, 0.01, 0.4, 0.2, 0.2, 0.38, 0.03, 0.26]],
			7: [[0, 0.71, 0.4, 0.71, 0.26, 0.38, 0.14, 0.02]],
			8: [[0.2, 0.4, 0.04, 0.55, 0.2, 0.72, 0.36, 0.55, 0.2, 0.4, 0, 0.2, 0.2, 0.01, 0.4, 0.2], 1],
			9: [[0.36, 0.48, 0.2, 0.35, 0.01, 0.52, 0.2, 0.71, 0.39, 0.52, 0.32, 0.22, 0.1, 0.02]],
		}
		const row = new T.Group()
		row.position.set(2.42, 0.62, 0.1)
		row.rotation.z = 0.12
		decorations.add(row)
		for (const [i, n] of [...year].entries()) {
			await world.nextFrame()
			const [p, closed] = D[n]!,
				pts = []
			for (let k = 0; k < p.length; k += 2) pts.push(V(p[k], 0, p[k + 1]))
			const cu = new T.CatmullRomCurve3(pts, !!closed, "centripetal"),
				g = new T.Group()
			g.position.x = i * 0.6
			row.add(g)
			mesh(new T.TubeGeometry(cu, 90, 0.078, 20, !!closed), silver, [0, 0, 0], g)
			if (!closed)
				for (const e of [pts[0], pts[pts.length - 1]])
					mesh(new T.SphereGeometry(0.078, 20, 14), silver, e!.toArray(), g)
			lift.push({ o: g, z: 0, a: 0.012, s: 1.1, p: i * 0.9, r: 0.03 })
			ofNewWorld(shade(2.62 + i * 0.595, 0.64 + i * 0.072, 0.36, 0.2, 0.75))
		}
		await world.nextFrame()
		const knot = V(4.62, 3.75, 0.05)
		mesh(
			new T.CylinderGeometry(0.07, 0.08, 0.07, 24).rotateX(Math.PI / 2),
			onyx,
			[knot.x, knot.y, 0.06],
			decorations
		)
		ofNewWorld(shade(knot.x, knot.y, 0.2, 0.2))
		;(
			[
				[4.62, 3.95, 1.62, 0.2, 0],
				[4.42, 3.6, 1.95, 0.19, 1],
				[4.8, 3.55, 1.98, 0.2, 2],
				[4.55, 3.95, 2.24, 0.19, 1],
				[4.78, 3.85, 1.3, 0.16, 2],
				[4.36, 3.85, 1.4, 0.15, 0],
			] as const
		).forEach(([x, y, z, q, k], i) => {
			const g = new T.Group()
			g.position.set(x, y, z)
			decorations.add(g)
			const b = mesh(new T.SphereGeometry(q, 36, 28), balloons[k]!, [0, 0, 0], g)
			b.scale.z = 1.16
			mesh(
				new T.ConeGeometry(0.022, 0.04, 12).rotateX(Math.PI / 2),
				balloons[k]!,
				[0, 0, -q * 1.18],
				g
			)
			const line = new T.Line(
				new T.BufferGeometry().setFromPoints([V(x, y, z), knot]),
				new T.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.4 })
			)
			decorations.add(line)
			lift.push({ o: g, z, a: 0.035, s: 0.7, p: i * 1.7, r: 0.05, line, q: q * 1.2 })
		})
		await world.nextFrame()
		mesh(
			new T.LatheGeometry(
				[
					[0.05, 0],
					[0.06, 0.006],
					[0.1, 0.03],
					[0.145, 0.075],
					[0.15, 0.082],
					[0.138, 0.075],
					[0.09, 0.035],
					[0, 0.02],
				].map(p => new T.Vector2(...p)),
				48
			).rotateX(Math.PI / 2),
			pearl,
			[2.04, 4.74, 0.602],
			decorations
		)
		;(
			[
				[0, 0, 0.075, 0.044],
				[0.075, 0.01, 0.085, 0.036],
				[-0.07, 0.02, 0.085, 0.04],
				[0.01, 0.078, 0.085, 0.037],
				[0.0, -0.078, 0.085, 0.038],
				[0.055, -0.055, 0.09, 0.03],
				[-0.055, -0.05, 0.09, 0.031],
				[0.058, 0.06, 0.09, 0.029],
				[-0.05, 0.066, 0.09, 0.03],
				[0.03, 0.02, 0.14, 0.036],
				[-0.035, -0.012, 0.14, 0.035],
				[0.01, -0.03, 0.185, 0.028],
			] as const
		).forEach(([x, y, z, q], i) =>
			mesh(
				new T.SphereGeometry(q, 20, 16),
				fruits[i % 3]!,
				[2.04 + x, 4.74 + y, 0.602 + z],
				decorations
			)
		)
	}
	await world.nextFrame()
	/* string lights for the party, and a black lamp beside the bed for every other night */
	const garland = ofNewWorld(new T.Group())
	scene.add(garland)
	const bulbs: T.Vector3[] = [],
		wire: T.Vector3[] = []
	{
		const hang = (a: T.Vector3, b: T.Vector3, n: number) => {
			let last: T.Vector3 | undefined
			for (let i = 0; i <= n; i++) {
				const u = i / n,
					p = V().lerpVectors(a, b, u)
				p.z -= Math.sin(((u * 4) % 1) * Math.PI) * 0.17
				if (last) wire.push(last, p)
				if (i % 3 === 1) bulbs.push(p.clone().add(V(0, 0, -0.03)))
				last = p
			}
		}
		hang(V(0.07, 0.03, 2.93), V(0.07, 4.06, 2.93), 72)
		hang(V(0.68, 4.93, 2.93), V(4.98, 4.93, 2.93), 72)
	}
	garland.add(
		new T.LineSegments(
			new T.BufferGeometry().setFromPoints(wire),
			new T.LineBasicMaterial({ color: 0x5a4632 })
		)
	)
	const lamps = bulbs.map((p, i) => {
		mesh(
			new T.SphereGeometry(0.017, 10, 8),
			new T.MeshBasicMaterial({ color: 0xfff0c8 }),
			p.toArray(),
			garland
		)
		const s = new T.Sprite(
			new T.SpriteMaterial({
				map: soft,
				color: 0xffb347,
				transparent: true,
				blending: T.AdditiveBlending,
				depthWrite: false,
			})
		)
		s.position.copy(p).add(V(0.03, -0.03, 0))
		garland.add(s)
		return { s, i }
	})
	{
		const [x, y, z] = [0.42, 1.76, 1.62]
		const shell = dye(onyx, 0xd8d4d0)
		shell.side = T.DoubleSide
		const dome = new T.SphereGeometry(0.2, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2)
		mesh(dome.rotateX(Math.PI / 2), shell, [x, y, z])
		mesh(new T.CylinderGeometry(0.006, 0.006, 1.18, 8).rotateX(Math.PI / 2), onyx, [x, y, z + 0.78])
		mesh(new T.CylinderGeometry(0.05, 0.05, 0.03, 24).rotateX(Math.PI / 2), onyx, [x, y, z + 1.37])
		const bulb = new T.MeshBasicMaterial({ color: 0xffe2ae })
		mesh(new T.SphereGeometry(0.055, 20, 14), bulb, [x, y, z + 0.02])
		const shine = (
			at: [number, number, number],
			width: number,
			height: number,
			opacity: number
		) => {
			const light = new T.Sprite(
				new T.SpriteMaterial({
					map: soft,
					color: 0xffa95a,
					transparent: true,
					opacity,
					blending: T.AdditiveBlending,
					depthWrite: false,
				})
			)
			light.position.set(...at)
			light.scale.set(width, height, 1)
			scene.add(light)
		}
		shine([x + 0.05, y - 0.05, z - 0.06], 0.62, 0.42, 0.55)
		shine([x + 0.1, y, z - 0.5], 1.2, 1.3, 0.2)
	}
	await world.nextFrame()
	const [rc, rg] = canvas(256, 256)
	rg.translate(128, 128)
	rg.fillStyle = "#0b0b0b"
	rg.beginPath()
	rg.arc(0, 0, 127, 0, 7)
	rg.fill()
	for (let i = 0; i < 15; i++) {
		rg.strokeStyle = `rgba(255,255,255,${0.05 + (i % 3) * 0.05})`
		rg.beginPath()
		rg.arc(0, 0, 50 + i * 5, 0, 7)
		rg.stroke()
	}
	for (const a of [0.3, 3.44]) {
		rg.fillStyle = "rgba(255,255,255,.2)"
		rg.beginPath()
		rg.moveTo(0, 0)
		rg.arc(0, 0, 122, a, a + 0.42)
		rg.fill()
	}
	rg.fillStyle = "#eee"
	rg.beginPath()
	rg.arc(0, 0, 42, 0, 7)
	rg.fill()
	rg.scale(0.062, 0.062)
	rg.translate(-405, -470)
	rg.fillStyle = "#111"
	rg.fill(world.logo, "evenodd")
	const waves = [0, 1, 2].map(() => {
		const m = mesh(
			new T.RingGeometry(0.128, 0.135, 64),
			new T.MeshBasicMaterial({
				color: 0xffffff,
				transparent: true,
				opacity: 0,
				blending: T.AdditiveBlending,
				depthWrite: false,
				side: T.DoubleSide,
			}),
			[1.52, 4.78, 0.75]
		)
		m.renderOrder = 4
		return m
	})
	const disc = mesh(
		new T.CircleGeometry(0.134, 56),
		new T.MeshBasicMaterial({ map: tex(rc) }),
		[1.52, 4.78, 0.7135]
	)
	const [bc, bq] = canvas(256, 256)
	bq.translate(128, 128)
	for (let i = 0; i < 3; i++) {
		bq.rotate((Math.PI * 2) / 3)
		for (let k = 0; k < 9; k++) {
			bq.fillStyle = "rgba(205,205,205,.11)"
			bq.beginPath()
			bq.ellipse(66, k * 5 - 20, 56, 30, 0.25, 0, 7)
			bq.fill()
		}
	}
	bq.fillStyle = "#d5d5d5"
	bq.beginPath()
	bq.arc(0, 0, 30, 0, 7)
	bq.fill()
	const head = new T.Group()
	head.position.set(3.39, 4.55, 1)
	head.rotation.set(Math.PI / 2, 0, -0.35, "ZYX")
	scene.add(head)
	mesh(
		new T.CircleGeometry(0.168, 48),
		new T.MeshBasicMaterial({
			color: 0x141414,
			transparent: true,
			opacity: 0.72,
			depthWrite: false,
		}),
		[0, 0, 0.03],
		head
	)
	const blades = mesh(
		new T.CircleGeometry(0.165, 48),
		new T.MeshBasicMaterial({ map: tex(bc), transparent: true, depthWrite: false }),
		[0, 0, 0.036],
		head
	)
	const steam = [0, 1, 2, 3].map(() => {
		const s = new T.Sprite(
			new T.SpriteMaterial({ map: soft, transparent: true, opacity: 0, depthWrite: false })
		)
		scene.add(s)
		return s
	})
	const CN = fest ? 70 : 0,
		cp = new Float32Array(CN * 3),
		cg = new T.BufferGeometry()
	for (let i = 0; i < CN; i++) {
		cp[i * 3] = 0.4 + seed(i) * 4.4
		cp[i * 3 + 1] = 0.3 + seed(i + 40) * 4.3
		cp[i * 3 + 2] = seed(i + 80) * 2.9
	}
	const paper = new Float32Array(CN * 3)
	for (let i = 0; i < CN; i++)
		new T.Color([0xffffff, 0xd0d0d4, 0x1a1a1c, 0xffd98a][i % 4]).toArray(paper, i * 3)
	cg.setAttribute("color", new T.BufferAttribute(paper, 3))
	cg.setAttribute("position", new T.BufferAttribute(cp, 3))
	if (CN)
		scene.add(
			ofNewWorld(
				new T.Points(
					cg,
					new T.PointsMaterial({
						vertexColors: true,
						size: 3 * Math.min(devicePixelRatio || 1, 2),
						sizeAttenuation: false,
						transparent: true,
						opacity: 0.9,
					})
				)
			)
		)
	/* fireworks behind the room, on the first night of the new world */
	const BN = 54,
		fireworks = [0, 1, 2].map(i => {
			const g = new T.BufferGeometry()
			g.setAttribute("position", new T.BufferAttribute(new Float32Array(BN * 6), 3))
			const m = new T.LineSegments(
				g,
				new T.LineBasicMaterial({
					color: [0xffc861, 0xff6f6f, 0x7fd8ff][i],
					transparent: true,
					opacity: 0,
					blending: T.AdditiveBlending,
					depthWrite: false,
				})
			)
			m.frustumCulled = false
			if (fest) scene.add(ofNewWorld(m))
			return { m, t: -i * 1.6 - 0.4, c: V(), q: 1, set: false, r: V(), u: V() }
		}),
		spots: [number, number, number][] = [
			[-4.5, 0.6, 1.9],
			[-3.4, -3, 1.9],
			[2.5, 9, 2],
			[7.6, 8.4, 2.1],
			[-4, 6, 2.4],
			[-6, -2, 2],
		],
		right = V(),
		up = V()
	await world.nextFrame()
	/* ---- a wink at the season's big film: another Earth in the sky. Original drawing from public NASA maps. They meet at midnight on 1 January 2027 ---- */
	let inc = (_dt: number, _time: number, _t: number) => {},
		pulse = 0,
		globePic: HTMLCanvasElement | null = null
	{
		scene.children.forEach(o => {
			if (!(o instanceof T.Points || o instanceof T.LineSegments)) return
			const m = o.material as T.PointsMaterial | T.LineBasicMaterial
			if (!m.transparent || newWorld.includes(o)) return
			ofOldWorld(o)
			m.color.multiplyScalar(m.opacity)
			m.transparent = false
			m.blending = T.AdditiveBlending
			m.depthTest = false
			o.renderOrder = -9
		})
		const U = {
			map: { value: null as T.Texture | null },
			A: { value: new T.Vector3() },
			B: { value: new T.Vector3() },
			C: { value: new T.Vector2() },
			X: { value: new T.Vector2() },
			as: { value: 1 },
			tm: { value: 0 },
			E: { value: 0.4 },
			pu: { value: 0 },
			on: { value: 0 },
			lod: { value: 1 },
			ra: { value: new T.Matrix3() },
			rb: { value: new T.Matrix3() },
			px: { value: 800 },
		}
		const bl = {
			transparent: false,
			depthTest: false,
			depthWrite: false,
			blending: T.CustomBlending,
			blendSrc: T.OneFactor,
			blendDst: T.OneMinusSrcAlphaFactor,
		}
		const sheet = new T.Mesh(
			new T.PlaneGeometry(2, 2),
			new T.ShaderMaterial({
				uniforms: U,
				vertexShader: EARTH_VERTEX,
				fragmentShader: EARTH_FRAGMENT,
				...bl,
			})
		)
		sheet.frustumCulled = false
		sheet.renderOrder = -6
		sheet.visible = false
		scene.add(sheet)
		/* broken pieces drifting out of the gap */
		const DN = small ? 90 : 170,
			ds = new Float32Array(DN * 4),
			dg = new T.BufferGeometry()
		for (let i = 0; i < DN * 4; i++) ds[i] = seed(i * 1.37 + 3)
		dg.setAttribute("position", new T.BufferAttribute(new Float32Array(DN * 3), 3))
		dg.setAttribute("s", new T.BufferAttribute(ds, 4))
		const dust = new T.Points(
			dg,
			new T.ShaderMaterial({
				uniforms: U,
				...bl,
				vertexShader: DUST_VERTEX,
				fragmentShader: DUST_FRAGMENT,
			})
		)
		dust.frustumCulled = false
		dust.renderOrder = -5
		dust.visible = false
		scene.add(dust)
		const rot = (m: T.Matrix3, lon: number, lat: number, roll: number) => {
			const e = new T.Matrix4()
				.makeRotationY((lon * Math.PI) / 180)
				.multiply(new T.Matrix4().makeRotationX((-lat * Math.PI) / 180))
				.multiply(new T.Matrix4().makeRotationZ(roll))
			m.setFromMatrix4(e)
		}
		let born = 0,
			nextP = 5,
			fade = 0
		const showEarth = async () => {
			await world.nextFrame()
			await decorated
			const im = await loadBitmap(asset("earth.webp"), world.signal)
			world.onEnd(() => im.close())
			const t = new T.Texture(im)
			t.flipY = false
			t.minFilter = T.LinearMipmapLinearFilter
			t.wrapS = T.RepeatWrapping
			t.anisotropy = 4
			t.needsUpdate = true
			await world.nextFrame()
			gl.initTexture(t)
			U.map.value = t
			sheet.visible = dust.visible = true
			world.zt = -1
			/* the same Earth, seen from the window */
			await world.nextFrame()
			const G = 460,
				[, mq] = canvas(1024, 1024)
			mq.drawImage(im, 0, 0, im.width, (im.height / 3) * 2, 0, 0, 1024, 1024)
			const src = mq.getImageData(0, 0, 1024, 1024).data,
				[gc, gq] = canvas(G, G),
				od = gq.createImageData(G, G),
				D = od.data,
				la = (8 * Math.PI) / 180,
				lo = (118 * Math.PI) / 180
			for (let y = 0; y < G; y++) {
				if (y % 40 === 0) await world.nextFrame()
				for (let x = 0; x < G; x++) {
					const a = ((x + 0.5) / G) * 2 - 1,
						b = 1 - ((y + 0.5) / G) * 2,
						l = a * a + b * b
					if (l > 1) continue
					const z = Math.sqrt(1 - l),
						b2 = b * Math.cos(la) + z * Math.sin(la),
						z2 = z * Math.cos(la) - b * Math.sin(la),
						u = ((Math.atan2(a, z2) + lo) / (2 * Math.PI) + 0.5 + 1) % 1,
						v = 0.5 - Math.asin(Math.max(-1, Math.min(1, b2))) / Math.PI,
						i = (Math.min(511, Math.floor(v * 512)) * 1024 + Math.floor(u * 1023)) * 4,
						j = i + 512 * 1024 * 4,
						cl = src[j]! / 255,
						k = (src[i]! / 255) * (1 - cl * 0.8) + cl * 0.85,
						sun = Math.max(0, -0.35 * a - 0.5 * b + 0.72 * z),
						c = k * (0.12 + sun * 0.95) + Math.pow(1 - z, 2.4) * 0.5,
						o = (y * G + x) * 4
					const ground = src[i]! / 255,
						isLand = clamp((ground - 0.1) / 0.12) * (1 - cl * 0.8),
						air = Math.pow(1 - z, 2.4) * 0.5
					D[o] = Math.min(255, (c * mix(0.5 + cl * 0.45, 0.95, isLand) + air * 0.2) * 235)
					D[o + 1] = Math.min(255, (c * mix(0.75 + cl * 0.2, 0.9, isLand) + air * 0.3) * 235)
					D[o + 2] = Math.min(255, (c * mix(1.25, 0.6, isLand) + 0.1 * sun + air * 0.5) * 235)
					D[o + 3] = 255 * Math.min(1, ((1 - Math.sqrt(l)) * G) / 2.5)
				}
			}
			gq.putImageData(od, 0, 0)
			globePic = gc
		}
		if (!world.isLight) showEarth().catch(() => {})
		inc = (dt, time, t) => {
			if (newYear.reborn) {
				sheet.visible = dust.visible = false
				const { clientWidth, clientHeight } = world.canvas
				clouds.drift(
					world.sky,
					world.still ? 40 : time / 1000,
					t,
					clientWidth / clientHeight,
					world.px,
					world.py
				)
				return
			}
			if (!U.map.value) return
			const s = time / 1000
			if (!born) born = s
			const age = world.still ? 60 : s - born,
				as = world.canvas.clientWidth / world.canvas.clientHeight,
				tall = as < 1,
				near = clamp(age / 70),
				left = Math.max(0, (newYear.at - Date.now()) / 1000),
				end = clamp(1 - left / 10),
				crash = clamp(1 - left / 2.4) ** 2,
				closing = 1 - Math.sqrt(clamp(left / 86400)),
				e2 = Math.max(near * near * (3 - 2 * near) * closing, world.deck.mood)
			const wide = world.still ? 0 : ease(clamp((10 - left) / 3.5))
			world.finale = wide * clamp(1 - t * 2)
			world.quake = world.still ? 0 : end * end * 0.5 + crash
			pulse = Math.max(pulse, world.deck.beat * world.deck.mood * 0.75)
			nextP -= dt
			if (nextP < 0 && !world.still) {
				nextP = end > 0 ? 1 : rnd(13, 8)
				pulse = 1
				world.pop(1, 0)
			}
			pulse *= Math.pow(0.22, dt)
			fade = world.still ? 1 : Math.min(1, fade + dt * 0.55)
			const r1 = tall ? 0.2 : 0.335,
				r2 = tall ? 0.215 : 0.385,
				an = (tall ? -0.2 : 0.84) + (world.still ? 0 : Math.sin(s * 0.07) * 0.02),
				gap = 0.12 * (1 - e2) + 0.012 + Math.sin(s * 0.35) * 0.002 - pulse * 0.004 - crash * 0.2,
				zoom = 1 + t * 0.9,
				X = U.X.value.set(Math.cos(an), Math.sin(an)),
				cx = as * (tall ? 0.5 : 0.236) - world.px * 0.012,
				cy = (tall ? 0.822 : 0.868) + world.py * 0.01 + t * 0.25
			U.C.value.set(cx, cy)
			U.A.value.set(cx - X.x * (r1 * zoom + gap / 2), cy - X.y * (r1 * zoom + gap / 2), r1 * zoom)
			U.B.value.set(cx + X.x * (r2 * zoom + gap / 2), cy + X.y * (r2 * zoom + gap / 2), r2 * zoom)
			U.as.value = as
			U.tm.value = world.still ? 20 : s % 600
			U.E.value = 0.42 + 0.5 * e2 + 0.16 * world.deck.mood + end * 0.5 + crash * 5
			if (world.finale > 0) {
				const w = world.finale,
					big = mix(r1 * zoom, tall ? 0.27 : 0.4, w),
					apart = mix(gap, (tall ? 0.14 : 0.3) * (left / 10) - crash * 0.24, w),
					turn = mix(an, 0.16, w)
				X.set(Math.cos(turn), Math.sin(turn))
				U.C.value.set(mix(cx, as / 2, w), mix(cy, 0.62, w))
				const { x, y } = U.C.value,
					half = big + apart / 2
				U.A.value.set(x - X.x * half, y - X.y * half, big)
				U.B.value.set(x + X.x * half, y + X.y * half, big)
			}
			U.pu.value = pulse
			U.on.value = fade * (1 - clamp((t - 0.55) / 0.4))
			U.px.value = world.canvas.height
			U.lod.value = Math.max(0, Math.log2(1024 / (r1 * world.canvas.height * 2.2)))
			rot(U.ra.value, 104 + age * 0.12, 14, 0.12)
			rot(U.rb.value, 128 - age * 0.1, -14, -0.25)
			sheet.visible = t < 0.97
			dust.visible = sheet.visible
		}
		const [cc, cq] = canvas(384, 128),
			ct = tex(cc)
		mesh(
			new T.BoxGeometry(0.6, 0.035, 0.21),
			new T.MeshBasicMaterial({ color: 0x0b0b0b }),
			[4.2, 4.975, 2.47]
		)
		quad(
			[3.912, 4.955, 2.377],
			[4.488, 4.955, 2.377],
			[4.488, 4.955, 2.563],
			[3.912, 4.955, 2.563],
			new T.MeshBasicMaterial({ map: ct })
		)
		const cg2 = new T.Sprite(
			new T.SpriteMaterial({
				map: soft,
				transparent: true,
				blending: T.AdditiveBlending,
				depthWrite: false,
				opacity: 0.16,
			})
		)
		cg2.position.set(4.2, 4.9, 2.47)
		cg2.scale.set(1, 0.5, 1)
		scene.add(cg2)
		let lastText = ""
		const clockUp = () => {
			const text = newYear.reborn
				? new Date().toTimeString().slice(0, 5)
				: world.isLight
					? "2026"
					: clockText((newYear.at - Date.now()) / 1000)
			if (text === lastText) return
			lastText = text
			cq.fillStyle = "#050505"
			cq.fillRect(0, 0, 384, 128)
			cq.fillStyle = "#ffb454"
			cq.font = '600 82px "Geist Mono",ui-monospace,Menlo,Consolas,monospace'
			cq.textAlign = "center"
			cq.textBaseline = "middle"
			cq.fillText(text, 192, 68, 356)
			ct.needsUpdate = true
		}
		clockUp()
		const i0 = inc
		inc = (a, b, c) => {
			i0(a, b, c)
			clockUp()
		}
	}
	await world.nextFrame()
	/* debris falling over the city */
	const fall = (dt: number) => {
		nextFire -= dt
		if (nextFire < 0) {
			nextFire = rnd(2.6, 0.7) / (1 + world.quake * 6)
			const big = Math.random() < 0.22
			rockets.push({
				x: rnd(VW * 0.95, VW * 0.25),
				y: -20,
				vx: -rnd(150, 60),
				vy: rnd(big ? 230 : 330, big ? 170 : 220),
				s: big ? rnd(4.6, 3.4) : rnd(2.4, 1.2),
				t: SEA - rnd(120, 20),
				v: 0,
				big,
			})
		}
		fg.globalCompositeOperation = "destination-out"
		fg.fillStyle = `rgba(0,0,0,${1 - Math.pow(0.06, dt)})`
		fg.fillRect(0, 0, VW, VH)
		fg.globalCompositeOperation = "lighter"
		fg.lineCap = "round"
		rockets = rockets.filter(r => {
			fg.strokeStyle = "rgba(255,176,84,.95)"
			fg.lineWidth = r.s
			fg.beginPath()
			fg.moveTo(r.x, r.y)
			r.x += r.vx * dt
			r.y += r.vy * dt
			fg.lineTo(r.x, r.y)
			fg.stroke()
			if (Math.random() < 0.5)
				sparks.push({
					x: r.x,
					y: r.y,
					vx: r.vx * 0.3 + rnd(24, -24),
					vy: r.vy * 0.25 + rnd(20, -30),
					l: 0.7,
					d: rnd(1.6, 0.9),
					s: r.s * 0.45,
				})
			if (r.y > r.t) {
				flash = Math.max(flash, r.big ? 1 : 0.45)
				for (let i = 0; i < (r.big ? 44 : 16); i++) {
					const a = -Math.PI * rnd(),
						v = (r.big ? 150 : 80) * Math.sqrt(rnd())
					sparks.push({
						x: r.x,
						y: r.y,
						vx: Math.cos(a) * v,
						vy: Math.sin(a) * v,
						l: 0.9,
						d: rnd(1.3, 0.7),
						s: rnd(2.6, 1.2),
					})
				}
				return false
			}
			return true
		})
		sparks = sparks.filter(p => {
			const x = p.x,
				y = p.y,
				k = Math.pow(0.25, dt)
			p.vx *= k
			p.vy = p.vy * k + 90 * dt
			p.x += p.vx * dt
			p.y += p.vy * dt
			p.l -= p.d * dt
			if (p.l <= 0) return false
			fg.strokeStyle = `rgba(255,150,70,${Math.min(1, p.l * 1.3)})`
			fg.lineWidth = p.s * (0.4 + p.l * 0.6)
			fg.beginPath()
			fg.moveTo(x, y)
			fg.lineTo(p.x + 0.1, p.y)
			fg.stroke()
			return true
		})
		flash *= Math.pow(0.06, dt)
	}
	const globe = () => {
		if (!globePic) return
		const y = 66 + 10 * Math.sin(clamp(performance.now() / 70000) * 1.57),
			R = 262,
			x = VW * 0.6
		vg.save()
		vg.beginPath()
		vg.rect(0, 0, VW, SEA)
		vg.clip()
		vg.globalCompositeOperation = "lighter"
		const f = vg.createRadialGradient(x, y, R * 0.94, x, y, R * 1.45)
		f.addColorStop(0, `rgba(255,255,255,${0.34 + pulse * 0.3})`)
		f.addColorStop(0.12, `rgba(255,255,255,${0.15 + pulse * 0.2})`)
		f.addColorStop(1, "rgba(255,255,255,0)")
		vg.fillStyle = f
		vg.fillRect(0, 0, VW, SEA)
		vg.globalCompositeOperation = "source-over"
		vg.drawImage(globePic, x - R, y - R, R * 2, R * 2)
		vg.restore()
		vg.save()
		vg.beginPath()
		vg.rect(0, SEA, VW, VH - SEA)
		vg.clip()
		vg.globalCompositeOperation = "lighter"
		vg.globalAlpha = 0.3 + pulse * 0.2
		vg.translate(0, SEA + SEA * 0.42)
		vg.scale(1, -0.42)
		vg.drawImage(globePic, x - R, y - R, R * 2, R * 2)
		vg.restore()
		vg.globalAlpha = 1
	}
	const addCostume = async () => {
		const steel = matcap("#484848", "#949494", "#ffdfb0")
		scene.add(ofOldWorld(await makeDoomCostume(steel, onyx, world.nextFrame)))
		ofOldWorld(shade(1.52, 0.9, 0.82, 0.76, 0.8, 0.634))
		ofOldWorld(shade(HELMET_AT.x, HELMET_AT.y, 0.24, 0.2, 0.85, HELMET_AT.seat + 0.012))
	}
	const clouds = createCloudSky()
	if (!world.isLight) scene.add(ofNewWorld(clouds.sheet))
	const tree = createTree(dye(pearl, 0x7a4a2a), dye(pearl, 0x5f9e4a), pearl)
	tree.group.position.set(3.35, 3.7, 0.05)
	scene.add(ofNewWorld(tree.group))
	ofNewWorld(shade(3.35, 3.7, 0.42, 0.36, 0.6, 0.048))
	ofNewWorld(shade(2.7, 2.1, 5, 4.6, 0.32, -0.2)).renderOrder = -8
	const sunlight = new T.MeshBasicMaterial({
		transparent: true,
		blending: T.AdditiveBlending,
		depthWrite: false,
	})
	for (const [from, to] of [
		[1.2, 2.05],
		[2.15, 3],
	] as const)
		ofNewWorld(
			quad(
				[from - 0.7, 1.9, 0.052],
				[to - 0.7, 1.9, 0.052],
				[to, 3.9, 0.052],
				[from, 3.9, 0.052],
				sunlight
			)
		)
	let bornAt = newYear.reborn ? -1e6 : 0
	const backdrop = new T.Color()
	const followSky = () => {
		const { light, glow } = world.sky
		day.value = mix(0.22, 1, light)
		linen.value = light
		gl.setClearColor(backdrop.lerpColors(MIDNIGHT, MORNING, light))
		sunlight.color.lerpColors(MOONLIGHT, SUNLIGHT, light).lerp(EVENING, glow * light * 0.8)
		sunlight.opacity = mix(0.09, 0.3, light)
	}
	const showNewWorld = () => {
		fresh.value = 1
		followSky()
		oldWorld.forEach(o => (o.visible = false))
		newWorld.forEach(o => (o.visible = true))
		sparks = []
		rockets = []
		fg.clearRect(0, 0, VW, VH)
		world.quake = world.finale = pulse = flash = 0
		world.drawn = ""
	}
	world.rebirth = () => {
		bornAt = performance.now() / 1000 + 5.6
		showNewWorld()
	}
	if (newYear.reborn) showNewWorld()
	let skip = 0
	const party = (dt: number, time: number, t: number) => {
		const move = !world.still
		{
			const a = V(1.52, 4.78, 0.72).project(cam),
				b = V(1.52, 4.78, 0.72)
					.addScaledVector(V().setFromMatrixColumn(cam.matrixWorld, 0), 0.15)
					.project(cam)
			world.deck.x = (a.x * 0.5 + 0.5) * world.canvas.clientWidth
			world.deck.y = (-a.y * 0.5 + 0.5) * world.canvas.clientHeight
			world.deck.r = (b.x - a.x) * 0.5 * world.canvas.clientWidth
			world.deck.show =
				t < 0.8 && a.z < 1 && world.deck.x > 0 && world.deck.x < world.canvas.clientWidth
		}
		if (!move) dt = 0
		const s = time / 1000
		inc(dt, time, t)
		if (newYear.reborn) followSky()
		if (newYear.reborn) tree.grow(move ? s - bornAt : 60, move ? s : 0)
		skip += dt
		if (!move || !small || skip > 0.032) {
			if (fest || !newYear.reborn) {
				;(newYear.reborn ? fire : fall)(move ? skip : 0)
				pool.opacity = flash * 0.32 + pulse * 0.2
			}
			drawView()
			skip = 0
		}
		lift.forEach(l => {
			const d = move ? Math.sin(s * l.s + l.p) * l.a : 0
			l.o.position.z = l.z + d
			l.o.rotation.y = move ? Math.sin(s * l.s * 0.8 + l.p) * l.r : 0
			if (l.line) {
				const a = l.line.geometry.attributes.position
				a!.setZ(0, l.z + d - l.q!)
				a!.needsUpdate = true
			}
		})
		lamps.forEach(({ s: q, i }) => {
			const b =
				(move ? 0.62 + 0.38 * Math.sin(s * 1.6 + i * 1.05) : 0.85) *
				(1 - pulse * (0.35 + 0.55 * seed(i + Math.floor(time / 70))))
			q.scale.setScalar(0.1 + b * 0.12)
			q.material.opacity = 0.3 + b * 0.5
		})
		if (!move) return
		{
			const w = world.deck.on ? 3.5 : 0
			world.deck.spin += (w - world.deck.spin) * Math.min(1, dt * 2.4)
			disc.rotation.z -= world.deck.spin * dt
		}
		waves.forEach((o, i) => {
			const u = (s * 0.32 + i / 3) % 1,
				k = clamp(world.deck.mood * 5)
			o.position.z = 0.74 + u * 0.62
			o.scale.setScalar(0.7 + u * 1.5)
			o.material.opacity = k * Math.sin(u * Math.PI) * (0.34 + world.deck.beat * 0.3)
		})
		blades.rotation.z = -s * 15
		steam.forEach((q, i) => {
			const u = (s * 0.22 + i / 4) % 1
			q.position.set(
				0.55 + Math.sin(u * 5 + i) * 0.018,
				2.22 + Math.cos(u * 4 + i) * 0.018,
				0.86 + u * 0.3
			)
			q.scale.setScalar(0.05 + u * 0.13)
			q.material.opacity = Math.sin(u * Math.PI) * 0.2
		})
		if (CN) {
			for (let i = 0; i < CN; i++) {
				let z = cp[i * 3 + 2]! - dt * (0.1 + seed(i) * 0.12)
				if (z < 0.05) z = 2.9
				cp[i * 3 + 2] = z
				cp[i * 3]! += Math.sin(s + i) * 0.0006
			}
			cg.attributes.position!.needsUpdate = true
		}
		if (fest && newYear.reborn && world.sky.light < 0.3)
			fireworks.forEach((b, k) => {
				b.t += dt
				if (b.t < 0) {
					b.m.material.opacity = 0
					return
				}
				if (b.t - dt < 0 || !b.set) {
					b.set = true
					b.c.set(...spots[Math.floor(Math.random() * spots.length)]!)
					b.q = rnd(1.7, 1)
					right.setFromMatrixColumn(cam.matrixWorld, 0)
					up.setFromMatrixColumn(cam.matrixWorld, 1)
					b.r = right.clone()
					b.u = up.clone()
				}
				const a = b.m.geometry.attributes.position,
					e = 1 - Math.exp(-b.t * 2.6),
					g = Math.max(0, 1 - Math.exp(-(b.t - 0.22) * 2.4))
				for (let i = 0; i < BN; i++) {
					const n = (i / BN) * Math.PI * 2 + seed(i) * 0.12,
						v = b.q * (i % 2 ? 1 : 0.62) * (0.9 + seed(i + k) * 0.1),
						f = (j: number): [number, number, number] => {
							const c = Math.cos(n) * v * j,
								d = Math.sin(n) * v * j - b.t * b.t * 0.05
							return [
								b.c.x + b.r.x * c + b.u.x * d,
								b.c.y + b.r.y * c + b.u.y * d,
								b.c.z + b.r.z * c + b.u.z * d,
							]
						}
					a!.setXYZ(i * 2, ...f(Math.min(e, g + 0.02)))
					a!.setXYZ(i * 2 + 1, ...f(e))
				}
				a!.needsUpdate = true
				b.m.material.opacity = 0.75 * Math.max(0, 1 - b.t / 2.1)
				if (b.t > 2.2) {
					b.t = -rnd(3.6, 0.8)
					b.set = false
				}
			})
	}
	bg.globalAlpha = 1
	for (let i = 0; i < 150 && (fest || !newYear.reborn); i++) (newYear.reborn ? fire : fall)(0.02)
	await world.nextFrame()
	/* Lux: a glowing ring with two eyes, floating over the coffee table, then beside the screen */
	const HS = 448,
		[hc, hq] = canvas(HS, HS),
		ht = tex(hc),
		holo = new T.Sprite(
			new T.SpriteMaterial({ map: ht, color: 0x9fe6ff, transparent: true, depthWrite: false })
		)
	holo.renderOrder = 6
	scene.add(holo)
	const TB = V(3.92, 2.2, 0.43),
		homeAt = V(3.92, 2.2, 1.38),
		deskAt = V(0.55, 2.16, 1.56)
	mesh(new T.CylinderGeometry(0.115, 0.13, 0.04, 48).rotateX(Math.PI / 2), onyx, [TB.x, TB.y, 0.45])
	const rim = mesh(
			new T.TorusGeometry(0.088, 0.008, 12, 56),
			new T.MeshBasicMaterial({ color: 0xffffff }),
			[TB.x, TB.y, 0.472]
		),
		glowUp = new T.Sprite(
			new T.SpriteMaterial({
				map: soft,
				transparent: true,
				blending: T.AdditiveBlending,
				depthWrite: false,
			})
		)
	glowUp.position.set(TB.x, TB.y, 0.5)
	scene.add(glowUp)
	let pow = 0,
		pt = 0,
		rimHov = 0,
		peekT = -4.5
	const [lc2, lq2] = canvas(8, 128),
		lf = lq2.createLinearGradient(0, 0, 0, 128)
	lf.addColorStop(0, "rgba(255,255,255,0)")
	lf.addColorStop(1, "rgba(255,255,255,.75)")
	lq2.fillStyle = lf
	lq2.fillRect(0, 0, 8, 128)
	const beam = mesh(
		new T.CylinderGeometry(0.27, 0.08, 0.62, 48, 1, true).rotateX(Math.PI / 2),
		new T.MeshBasicMaterial({
			map: tex(lc2),
			transparent: true,
			opacity: 0.3,
			blending: T.AdditiveBlending,
			depthWrite: false,
			side: T.DoubleSide,
		}),
		[TB.x, TB.y, 0.78]
	)
	beam.renderOrder = 5
	let blinkAt = 2,
		ex = 0,
		ey = 0,
		hov = 0
	const probe = V()
	const drawHolo = (s: number) => {
		const q = hq,
			c = HS / 2,
			F = world.luxFace,
			lv = F.level
		hov += ((F.hover ? 1 : 0) - hov) * 0.15
		q.setTransform(1, 0, 0, 1, 0, 0)
		q.clearRect(0, 0, HS, HS)
		q.translate(c, c)
		const g0 = q.createRadialGradient(0, 0, 96, 0, 0, 222)
		g0.addColorStop(0, `rgba(205,222,255,${0.3 + hov * 0.2 + lv * 0.25})`)
		g0.addColorStop(0.35, `rgba(205,222,255,${0.1 + lv * 0.12})`)
		g0.addColorStop(1, "rgba(205,222,255,0)")
		q.fillStyle = g0
		q.fillRect(-c, -c, HS, HS)
		const R = 132 + lv * 5 + hov * 4
		q.beginPath()
		q.arc(0, 0, R, 0, 7)
		const g1 = q.createRadialGradient(0, -20, 20, 0, 0, R)
		g1.addColorStop(0, "rgba(26,30,38,.9)")
		g1.addColorStop(0.72, "rgba(48,55,68,.86)")
		g1.addColorStop(1, "rgba(168,188,226,.82)")
		q.fillStyle = g1
		q.fill()
		q.save()
		q.beginPath()
		q.arc(0, 0, R - 6, 0, 7)
		q.clip()
		const sh = q.createLinearGradient(0, -R, 0, -R * 0.2)
		sh.addColorStop(0, "rgba(255,255,255,.34)")
		sh.addColorStop(1, "rgba(255,255,255,0)")
		q.fillStyle = sh
		q.beginPath()
		q.ellipse(0, -R * 0.62, R * 0.72, R * 0.34, 0, 0, 7)
		q.fill()
		q.restore()
		q.shadowColor = "#cfe0ff"
		q.shadowBlur = 26 + lv * 26
		q.strokeStyle = "#fff"
		q.lineWidth = 9
		q.beginPath()
		q.arc(0, 0, R, 0, 7)
		q.stroke()
		q.shadowBlur = 0
		q.lineCap = "round"
		for (const [r, w, a, sp, parts] of [
			[
				R + 20,
				2.5,
				0.75,
				0.5,
				[
					[0, 1.3],
					[2.2, 0.7],
					[3.9, 1.1],
				],
			],
			[
				R + 38,
				1.8,
				0.45,
				-0.32,
				[
					[0.5, 0.9],
					[2.6, 1.5],
					[5, 0.5],
				],
			],
		] as const) {
			q.lineWidth = w
			q.strokeStyle = `rgba(230,238,255,${a})`
			for (const [b, l] of parts) {
				q.beginPath()
				q.arc(0, 0, r + lv * 8, b + s * sp, b + l + s * sp)
				q.stroke()
				const e = b + l + s * sp
				q.fillStyle = "#fff"
				q.beginPath()
				q.arc(Math.cos(e) * (r + lv * 8), Math.sin(e) * (r + lv * 8), w * 1.7, 0, 7)
				q.fill()
			}
		}
		for (let i = 0; i < 14; i++) {
			const a = seed(i) * 6.3 + s * (0.1 + seed(i + 9) * 0.15),
				r = R + 26 + ((seed(i + 20) * 40 + s * 7) % 44)
			q.fillStyle = `rgba(255,255,255,${0.75 * (1 - (r - R - 26) / 44)})`
			q.beginPath()
			q.arc(Math.cos(a) * r, Math.sin(a) * r, 1.8, 0, 7)
			q.fill()
		}
		ex +=
			((world.still ? 0 : world.luxFace.on ? world.mx * 15 : world.luxFace.look || 0) - ex) *
			(world.luxFace.on ? 0.12 : 0.3)
		ey += ((world.still ? 0 : world.my) * 10 - ey) * 0.12
		const talk = F.talk,
			happy = (F.happy > 0.04 && talk < 0.5) || F.happy > 0.55
		const open = s > blinkAt ? 0.15 : 1
		if (s > blinkAt + 0.13) blinkAt = s + 2 + seed(Math.floor(s)) * 3.4
		q.translate(ex, ey - 4 - talk * 12)
		q.shadowColor = "#cfe0ff"
		q.shadowBlur = 20
		q.fillStyle = q.strokeStyle = "#fff"
		for (const k of [-1, 1]) {
			if (happy) {
				q.lineWidth = 13
				q.beginPath()
				q.arc(k * 46, 9, 21, Math.PI * 1.12, Math.PI * 1.88)
				q.stroke()
			} else {
				const h = (13 + hov * 15 + talk * 17) * open,
					w = 46 - hov * 8 - talk * 12
				q.beginPath()
				q.roundRect(k * 46 - w / 2, -h / 2, w, Math.max(4, h), Math.min(w, Math.max(4, h)) / 2)
				q.fill()
			}
		}
		if (talk > 0.05) {
			q.lineWidth = 6
			q.globalAlpha = Math.min(1, talk * 1.3)
			q.beginPath()
			for (let i = 0; i <= 30; i++) {
				const u = i / 30,
					y = 54 + Math.sin(u * Math.PI) * Math.sin(u * 15 + s * 15) * (3 + lv * 24)
				if (i) {
					q.lineTo(-34 + u * 68, y)
				} else {
					q.moveTo(-34 + u * 68, y)
				}
			}
			q.stroke()
			q.globalAlpha = 1
		}
		q.shadowBlur = 0
		ht.needsUpdate = true
	}
	world.drawLux = seconds => {
		drawHolo(seconds)
		return hc
	}
	const placeHolo = (time: number, t: number) => {
		const pd = Math.min(0.14, (time - pt) / 1000)
		pt = time
		pow = world.still ? +world.luxFace.on : clamp(pow + (world.luxFace.on ? pd / 1.15 : -pd / 0.6))
		world.luxFace.up = pow
		const rise = ease(clamp((pow - 0.3) / 0.7)),
			lit = clamp(pow / 0.35),
			wink = (time / 1000) % 8,
			near = (rimHov += ((world.luxFace.hover ? 1 : 0) - rimHov) * 0.12),
			idle = world.still
				? 0.12
				: Math.max(
						0.1 + 0.05 * Math.sin(time / 1500),
						wink < 0.16 || (wink > 0.34 && wink < 0.5) ? 0.5 : 0,
						near
					)
		rim.material.color.setScalar(mix(0.1 + idle * 0.8, 1, lit))
		glowUp.scale.setScalar(0.26 + idle * 0.2 + lit * 0.2)
		glowUp.material.opacity = mix(idle * 0.5, 0.6, lit)
		const s = world.still ? 1 : time / 1000,
			u = ease(clamp((t - 0.12) / 0.7)),
			tall = H > W * 1.1
		holo.position.lerpVectors(homeAt, deskAt, u)
		holo.position.z = mix(TB.z + 0.1, holo.position.z, rise)
		holo.position.z +=
			Math.sin(u * Math.PI) * 0.45 + (world.still ? 0 : Math.sin(s * 1.25) * 0.035 * (1 - u * 0.7))
		const k = Math.exp(mix(Math.log(tall ? 1.75 : 1.32), Math.log(tall ? 0.52 : 0.34), u))
		holo.scale.setScalar(k * Math.max(0.02, rise))
		holo.material.opacity = pow < 1 && !world.still ? rise * (0.55 + Math.random() * 0.45) : 1
		holo.visible = t < 1.6 && rise > 0
		beam.visible = t < 1.6 && lit > 0
		beam.scale.z = Math.max(0.02, lit)
		beam.position.z = 0.47 + 0.31 * lit
		beam.material.opacity =
			(0.26 + (world.still ? 0 : Math.sin(s * 3) * 0.04) + world.luxFace.level * 0.2) *
			clamp(1 - u * 3) *
			lit
		if (holo.visible) drawHolo(s)
		const out = world.luxFace.on
		if (!out) holo.position.set(TB.x, TB.y, 0.47)
		probe.copy(holo.position).project(cam)
		world.luxPos.x = (probe.x * 0.5 + 0.5) * W
		world.luxPos.y = (-probe.y * 0.5 + 0.5) * H
		up.setFromMatrixColumn(cam.matrixWorld, 1)
		probe
			.copy(holo.position)
			.addScaledVector(up, out ? k * 0.34 : 0.13)
			.project(cam)
		world.luxPos.r = Math.max(20, world.luxPos.y - (-probe.y * 0.5 + 0.5) * H)
		world.luxPos.show = t < (out ? 1.3 : 0.45) && probe.z < 1
		/* now and then he peeks out, glitching, looks around and hides again */
		if (world.luxFace.on || pow > 0 || world.still || t > 0.3) {
			peekT = world.luxFace.on ? -6 : Math.min(peekT, -2)
			return
		}
		peekT += pd
		if (peekT < 0) return
		if (peekT > 2.5) {
			peekT = -rnd(17, 12)
			return
		}
		const e = ease(clamp(peekT / 0.22)) * (1 - ease(clamp((peekT - 2.2) / 0.26))),
			jump = Math.random() < 0.1 ? rnd(0.03, -0.03) : 0
		world.luxFace.look = peekT < 0.55 ? 0 : peekT < 1.15 ? -26 : peekT < 1.8 ? 26 : 0
		holo.visible = beam.visible = true
		holo.position.set(TB.x, TB.y + jump, TB.z - 0.06 + 0.215 * e)
		holo.scale.setScalar(tall ? 1.3 : 1.02)
		holo.material.opacity =
			e * (peekT < 0.35 || peekT > 2.1 ? rnd(1, 0.2) : Math.random() < 0.12 ? 0.35 : 0.92)
		beam.scale.z = 0.4
		beam.position.z = 0.47 + 0.12
		beam.material.opacity = 0.3 * e * rnd(1, 0.5)
		rim.material.color.setScalar(e)
		glowUp.material.opacity = 0.5 * e
		drawHolo(s)
		const q = hq,
			burst = peekT < 0.4 || peekT > 2.05 || Math.random() < 0.13
		q.setTransform(1, 0, 0, 1, 0, 0)
		if (burst)
			for (let i = 0; i < 7; i++) {
				const y = Math.floor(rnd(300, 60)),
					h = Math.floor(rnd(26, 6)),
					dx = Math.round(rnd(46, -46))
				const strip = q.getImageData(0, y, HS, h)
				q.clearRect(0, y, HS, h)
				q.putImageData(strip, dx, y)
			}
		q.globalCompositeOperation = "destination-out"
		for (let y = (time / 40) % 7; y < HS; y += 7) {
			q.fillStyle = "rgba(0,0,0,.28)"
			q.fillRect(0, y, HS, 2)
		}
		const cut = q.createLinearGradient(0, 238, 0, 292)
		cut.addColorStop(0, "rgba(0,0,0,0)")
		cut.addColorStop(1, "#000")
		q.fillStyle = cut
		q.fillRect(0, 238, HS, HS)
		q.globalCompositeOperation = "source-over"
	}
	let was = 0
	tickRoom = (time, t) => {
		const dt = Math.min(0.05, (time - was) / 1000)
		was = time
		party(dt, time, t)
		placeHolo(time, t)
	}
	const st = new T.CanvasTexture(sc)
	st.colorSpace = T.SRGBColorSpace
	st.anisotropy = 8
	st.generateMipmaps = true
	st.minFilter = T.LinearMipmapLinearFilter
	quad(
		[0.3625, 2.395, 0.905],
		[0.3625, 3.405, 0.905],
		[0.3625, 3.405, 1.495],
		[0.3625, 2.395, 1.495],
		new T.MeshBasicMaterial({ map: st })
	)
	/* stops: what to look at, from where, how far, and half the width and height that must fit */
	const stops = [
		{ t: V(2.45, 2.5, 1.05), d: V(17.55, -17.5, 12.55), r: 27.8, w: 4.15, h: 3.5 },
		{ t: V(0.36, 2.93, 1.2), d: V(1, -0.33, 0.24), r: 2.7, w: 0.86, h: 0.62 },
		{ t: V(0.3625, 2.9, 1.2), d: V(1, 0, 0), r: 0.78, w: 0, h: 0 },
	]
	const keys = stops.map(k => ({ ...k, p: k.d.clone().normalize().multiplyScalar(k.r).add(k.t) }))
	const P = V(),
		L = V(),
		o = V()
	let W = 0,
		H = 0
	const half = (k: { w: number; h: number }, a: number) =>
		k.w ? Math.max(k.h, k.w / a) : Math.min(0.295, 0.472 / a)
	function size() {
		const w = world.canvas.clientWidth,
			h = world.canvas.clientHeight
		if (w && h && (w !== W || h !== H)) {
			W = w
			H = h
			gl.setSize(w, h, false)
			world.zt = -1
		}
	}
	decorate().catch(onFail)
	const render = (t: number, time: number) => {
		const i = Math.min(ROOM - 1, Math.floor(t)),
			f = t - i,
			a = keys[i],
			b = keys[i + 1],
			as = W / H
		L.lerpVectors(a!.t, b!.t, f)
		P.lerpVectors(a!.p, b!.p, f)
		const s = clamp(1 - t)
		if (s > 0) {
			o.copy(P).sub(L)
			o.applyAxisAngle(
				cam.up,
				-world.px * 0.13 * s + (world.still ? 0 : Math.sin(time / 5200) * 0.035 * s)
			)
			o.z += world.py * 1.6 * s + (world.still ? 0 : Math.sin(time / 6900) * 0.35 * s)
			P.copy(L).add(o)
		}
		const hh =
			Math.exp(mix(Math.log(half(a!, as)), Math.log(half(b!, as)), f)) * (1 + world.finale * 0.7)
		cam.position.copy(P)
		cam.fov = (2 * Math.atan(hh / P.distanceTo(L)) * 180) / Math.PI
		cam.aspect = as
		const e = clamp(1 - t * 1.2)
		cam.setViewOffset(
			W,
			H,
			as > 1 ? -W * 0.1 * e * (1 - world.finale) : 0,
			mix((as > 1 ? H * 0.02 : H * 0.1) * e, -H * 1.05, world.finale) +
				(t > 0.4 && t < 1.6 ? H * 0.08 * clamp(Math.min((t - 0.4) * 2, (1.6 - t) * 2)) : 0),
			W,
			H
		)
		cam.lookAt(L)
		if (world.quake > 0) {
			const k = world.quake * 0.012
			cam.rotateX(Math.sin(time / 31) * k)
			cam.rotateY(Math.sin(time / 37 + 2) * k)
		}
		cam.updateProjectionMatrix()
		if (drawScreen(t, time)) st.needsUpdate = true
		if (t < 1.35) tickRoom(time, t)
		gl.render(scene, cam)
	}

	return { size, render }
}
