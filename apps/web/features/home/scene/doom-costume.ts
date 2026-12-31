import * as T from "three"

import { clamp } from "./world"

type Metals = { steel: T.MeshMatcapMaterial; dark: T.Material }

/** Where the outfit lies on the bed: the middle of the collar, with the hem toward the foot end. */
const NECK_X = 1.02
const MIDDLE_Y = 0.9
const LENGTH = 1.08
const LIGHT = new T.Vector3(0.35, -0.45, 0.82).normalize()

const bump = (x: number, width: number) => Math.exp(-((x / width) ** 2))

/** The room has no lamps, so cloth carries its light in the color of each vertex. */
function shadeCloth(geometry: T.BufferGeometry, tone: (index: number) => number) {
	geometry.computeVertexNormals()
	const normals = geometry.getAttribute("normal")
	const colors = new Float32Array(normals.count * 3)
	const normal = new T.Vector3()
	for (let i = 0; i < normals.count; i++) {
		normal.fromBufferAttribute(normals, i)
		colors.fill(tone(i) * (0.12 + 1.25 * Math.max(0, normal.dot(LIGHT)) ** 2.4), i * 3, i * 3 + 3)
	}
	geometry.setAttribute("color", new T.BufferAttribute(colors, 3))
	return new T.Mesh(
		geometry,
		new T.MeshBasicMaterial({ color: 0x58c878, vertexColors: true, side: T.DoubleSide })
	)
}

const halfWidth = (v: number) => 0.36 + 0.24 * Math.pow(clamp(v * 1.4), 0.7) + 0.02 * v

/** Height of the cloak at `u` (-1 to 1 across) and `v` (0 at the collar, 1 at the hem). */
function clothHeight(u: number, v: number) {
	const across = Math.abs(u)
	const body = 0.075 * bump(u, 0.42) * (1 - 0.45 * v)
	const folds =
		0.024 * Math.cos(u * 21 + Math.sin(v * 5) * 0.9) * clamp(v * 2.2) * clamp((across - 0.2) * 4)
	const opening = 0.02 * bump(across - 0.31 - 0.08 * v, 0.04)
	const edge = clamp((1 - across) * 9) * clamp((1 - v) * 16)
	return 0.628 + (0.022 + body + folds + opening) * edge
}

const onCloth = (u: number, v: number, lift = 0) =>
	new T.Vector3(NECK_X + v * LENGTH, MIDDLE_Y + u * halfWidth(v), clothHeight(u, v) + lift)

function makeCloak() {
	const columns = 200
	const rows = 72
	const geometry = new T.PlaneGeometry(1, 1, columns, rows)
	const position = geometry.getAttribute("position")
	const tones: number[] = []
	for (let j = 0; j <= rows; j++) {
		for (let i = 0; i <= columns; i++) {
			const u = (i / columns) * 2 - 1
			const v = j / rows
			const point = onCloth(u, v)
			point.x += 0.018 * Math.cos(u * 21) * v ** 4
			position.setXYZ(j * (columns + 1) + i, point.x, point.y, point.z)
			const isTunic = Math.abs(u) < 0.3 + 0.08 * v
			tones.push(isTunic ? 0.085 : 0.034)
		}
	}
	const cloak = new T.Group()
	cloak.add(shadeCloth(geometry, i => tones[i]!))
	for (const side of [1, -1]) {
		const hem = Array.from({ length: 30 }, (_, i) => {
			const v = 0.03 + (i / 29) * 0.93
			return onCloth(side * (0.3 + 0.08 * v), v, 0.004)
		})
		const trim = new T.TubeGeometry(new T.CatmullRomCurve3(hem), 90, 0.011, 8)
		cloak.add(shadeCloth(trim, () => 0.3))
	}
	return cloak
}

/** An empty hood: a thick soft rim over a dark, flat back. */
function makeHood() {
	const group = new T.Group()
	const rim = new T.TorusGeometry(0.128, 0.05, 20, 72)
	const position = rim.getAttribute("position")
	for (let i = 0; i < position.count; i++) {
		const x = position.getX(i)
		const y = position.getY(i)
		const angle = Math.atan2(y, x)
		const peak = 1 + 0.2 * Math.pow(Math.max(0, -Math.cos(angle)), 6)
		const crease = 1 + 0.02 * Math.sin(angle * 9)
		position.setXYZ(i, x * 1.12 * peak * crease, y * 0.98 * crease, position.getZ(i) * 1.15)
	}
	const back = new T.CircleGeometry(0.15, 40)
	group.add(
		shadeCloth(rim, () => 0.042),
		shadeCloth(back, () => 0.004)
	)
	return group
}

/** Steel plate with eye openings, a mouth grille and rivets. The forehead is at the top. */
function drawMask() {
	const canvas = document.createElement("canvas")
	canvas.width = canvas.height = 512
	const g = canvas.getContext("2d")!
	g.fillStyle = "#e4e4e4"
	g.fillRect(0, 0, 512, 512)
	const plate = (path: string, fill: string) => {
		g.fillStyle = fill
		g.fill(new Path2D(path))
	}
	for (const side of [1, -1]) {
		g.save()
		g.translate(256, 0)
		g.scale(side, 1)
		plate("M30 172L150 160Q172 190 156 226L104 242Q54 238 30 214Z", "#777")
		plate("M44 186L142 175Q156 194 144 216L102 227Q62 224 44 206Z", "#030303")
		g.strokeStyle = "#5a5a5a"
		g.lineWidth = 7
		g.stroke(new Path2D("M26 0V160M176 250Q120 300 96 420M176 250L250 236"))
		g.fillStyle = "#4a4a4a"
		for (const [x, y] of [
			[52, 60],
			[52, 118],
			[130, 92],
			[196, 150],
			[196, 286],
			[158, 344],
			[122, 412],
		] as const) {
			g.beginPath()
			g.arc(x, y, 9, 0, 7)
			g.fill()
		}
		g.restore()
	}
	plate("M236 176H276L292 318H220Z", "#fff")
	for (let i = -3; i <= 3; i++) plate(`M${250 + i * 19} 356h12v58h-12Z`, "#060606")
	const texture = new T.CanvasTexture(canvas)
	texture.colorSpace = T.SRGBColorSpace
	texture.anisotropy = 8
	return texture
}

function makeMask(steel: T.MeshMatcapMaterial) {
	const cells = 56
	const geometry = new T.PlaneGeometry(1, 1, cells, cells)
	const position = geometry.getAttribute("position")
	const uv = geometry.getAttribute("uv")
	for (let j = 0; j <= cells; j++) {
		for (let i = 0; i <= cells; i++) {
			const s = (i / cells) * 2 - 1
			const t = (j / cells) * 2 - 1
			const across = s * Math.sqrt(1 - (t * t) / 2)
			const down = t * Math.sqrt(1 - (s * s) / 2)
			const dome = Math.sqrt(Math.max(0, 1 - across * across - down * down))
			const nose = 0.026 * bump(across, 0.13) * bump(down - 0.08, 0.26)
			const brow = 0.012 * bump(down + 0.36, 0.09) * bump(across, 0.6)
			const eyes = 0.012 * bump(Math.abs(across) - 0.37, 0.2) * bump(down + 0.2, 0.12)
			const index = j * (cells + 1) + i
			const jaw = 1 - 0.2 * Math.max(0, down) ** 1.5
			position.setXYZ(index, down * 0.128, across * 0.1 * jaw, dome * 0.075 + nose + brow - eyes)
			uv.setXY(index, across / 2 + 0.5, 0.5 - down / 2)
		}
	}
	geometry.computeVertexNormals()
	const material = steel.clone()
	material.map = drawMask()
	material.side = T.DoubleSide
	const mask = new T.Mesh(geometry, material)
	return mask
}

const UP = new T.Vector3(0, 1, 0)

/** A plate of armor between two points. */
function makePlate(
	from: T.Vector3,
	to: T.Vector3,
	wide: number,
	narrow: number,
	metal: T.Material
) {
	const along = new T.Vector3().subVectors(to, from)
	const plate = new T.Mesh(new T.CylinderGeometry(narrow, wide, along.length(), 28), metal)
	plate.position.copy(from).addScaledVector(along, 0.5)
	plate.quaternion.setFromUnitVectors(UP, along.normalize())
	return plate
}

function makeArm(side: 1 | -1, { steel, dark }: Metals) {
	const group = new T.Group()
	const at = (x: number, y: number, z: number) => new T.Vector3(x, MIDDLE_Y + side * y, z)
	const shoulder = at(1.13, 0.235, 0.735)
	const elbow = at(1.37, 0.365, 0.725)
	const wrist = at(1.58, 0.33, 0.715)
	const cap = new T.Mesh(new T.SphereGeometry(0.068, 28, 20), steel)
	cap.position.copy(shoulder)
	cap.scale.z = 0.8
	const joint = new T.Mesh(new T.SphereGeometry(0.046, 24, 16), dark)
	joint.position.copy(elbow)
	group.add(
		cap,
		joint,
		makePlate(shoulder, elbow, 0.052, 0.042, steel),
		makePlate(elbow, wrist, 0.05, 0.038, steel)
	)
	for (const share of [0.45, 0.62, 0.79]) {
		const ring = new T.Mesh(new T.TorusGeometry(0.047, 0.006, 8, 32), dark)
		ring.position.lerpVectors(shoulder, elbow, share)
		ring.quaternion.setFromUnitVectors(
			new T.Vector3(0, 0, 1),
			new T.Vector3().subVectors(elbow, shoulder).normalize()
		)
		group.add(ring)
	}
	const cuff = new T.Mesh(new T.CylinderGeometry(0.058, 0.044, 0.05, 28), steel)
	cuff.position.copy(wrist).lerp(elbow, 0.12)
	cuff.quaternion.setFromUnitVectors(UP, new T.Vector3().subVectors(elbow, wrist).normalize())
	const palm = new T.Mesh(new T.SphereGeometry(0.04, 24, 16), steel)
	palm.position.copy(at(1.625, 0.318, 0.71))
	palm.scale.set(1.15, 0.95, 0.6)
	group.add(cuff, palm)
	for (let finger = 0; finger < 4; finger++) {
		const y = 0.291 + finger * 0.018
		group.add(makePlate(at(1.645, y, 0.712), at(1.71, y - 0.004, 0.69), 0.0095, 0.007, steel))
	}
	return group
}

function makeBelt({ steel, dark }: Metals) {
	const group = new T.Group()
	const waist = 0.47
	const points = Array.from({ length: 25 }, (_, i) => onCloth((i / 24 - 0.5) * 0.82, waist, 0.006))
	const strap = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points), 60, 0.026, 12), dark)
	strap.scale.z = 1
	group.add(strap)
	for (const [u, v, size] of [
		[0, waist, 0.045],
		[-0.2, waist, 0.026],
		[0.2, waist, 0.026],
		[-0.44, 0.07, 0.034],
		[0.44, 0.07, 0.034],
	] as const) {
		const disc = new T.Mesh(new T.CylinderGeometry(size * 0.86, size, 0.016, 32), steel)
		disc.rotation.x = Math.PI / 2
		disc.position.copy(onCloth(u, v, 0.028))
		group.add(disc)
	}
	const chain = Array.from({ length: 13 }, (_, i) => {
		const u = (i / 12 - 0.5) * 0.88
		return onCloth(u, 0.07 + 0.09 * (1 - (u / 0.44) ** 2), 0.014)
	})
	group.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(chain), 48, 0.009, 8), steel))
	return group
}

/** The steel helmet: the mask, a skull plate behind it and an open collar. The crown points along -x. */
function makeHelmet({ steel, dark }: Metals) {
	const skull = new T.SphereGeometry(1, 48, 36)
	const position = skull.getAttribute("position")
	for (let i = 0; i < position.count; i++) {
		const z = position.getZ(i)
		const jaw = 1 - 0.12 * Math.max(0, position.getX(i))
		position.setXYZ(
			i,
			position.getX(i) * 0.13,
			position.getY(i) * 0.102 * jaw,
			z * (z > 0 ? 0.045 : 0.13)
		)
	}
	skull.computeVertexNormals()
	const seam = new T.Mesh(new T.TorusGeometry(1, 0.045, 10, 64), dark)
	seam.scale.set(0.13, 0.102, 0.13)
	seam.position.z = -0.004
	const collar = new T.Mesh(new T.CylinderGeometry(0.068, 0.082, 0.07, 40, 1, true), steel)
	collar.rotation.z = Math.PI / 2
	collar.position.set(0.12, 0, -0.035)
	const lip = new T.Mesh(new T.TorusGeometry(0.082, 0.008, 10, 48), dark)
	lip.rotation.y = Math.PI / 2
	lip.position.set(0.152, 0, -0.035)
	const helmet = new T.Group()
	helmet.add(makeMask(steel), new T.Mesh(skull, steel), seam, collar, lip)
	return helmet
}

/** The helmet waits on the armchair, facing the visitor. */
export const HELMET_AT = { x: 2.93, y: 2.68, seat: 0.5 }

/** An original outfit after the film's armored villain: hooded cloak and gauntlets on the bed, helmet on the chair. */
export async function makeDoomCostume(
	steel: T.MeshMatcapMaterial,
	dark: T.Material,
	nextFrame: () => Promise<void>
) {
	const metals = { steel, dark }
	const outfit = new T.Group()
	const hood = makeHood()
	hood.position.set(NECK_X - 0.12, MIDDLE_Y - 0.01, 0.735)
	hood.rotation.set(0.12, 0.2, 0)
	hood.scale.set(1.35, 1.35, 1)

	await nextFrame()
	const helmet = makeHelmet(metals)
	const scale = 1.45
	const facing = new T.Vector3(0.5, -0.86, 0).normalize()
	const down = new T.Vector3(0, 0, -1)
	helmet.quaternion.setFromRotationMatrix(
		new T.Matrix4().makeBasis(down, new T.Vector3().crossVectors(facing, down), facing)
	)
	helmet.scale.setScalar(scale)
	helmet.position.set(HELMET_AT.x, HELMET_AT.y, HELMET_AT.seat + 0.162 * scale)

	await nextFrame()
	outfit.add(makeCloak(), hood)
	await nextFrame()
	outfit.add(makeArm(1, metals), makeArm(-1, metals), makeBelt(metals), helmet)
	return outfit
}
