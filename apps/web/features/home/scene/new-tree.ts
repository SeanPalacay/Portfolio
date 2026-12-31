import * as T from "three"

import { clamp } from "./world"

const LEAVES = 760

const noise = (n: number) => {
	const s = Math.sin(n * 91.7 + 4.1) * 43758.5453
	return s - Math.floor(s)
}

export function createTree(bark: T.Material, leaf: T.Material, pot: T.Material) {
	const group = new T.Group()
	const at = (x: number, y: number, z: number) => new T.Vector3(x, y, z)
	const limb = (points: T.Vector3[], radius: number) =>
		group.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points), 24, radius, 10), bark))

	const profile: [number, number][] = [
		[0, 0],
		[0.17, 0],
		[0.23, 0.3],
		[0.2, 0.3],
		[0.19, 0.26],
		[0, 0.26],
	]
	group.add(
		new T.Mesh(
			new T.LatheGeometry(
				profile.map(p => new T.Vector2(...p)),
				48
			).rotateX(Math.PI / 2),
			pot
		)
	)
	const fork = at(0.03, 0.02, 0.86)
	limb([at(0, 0, 0.2), at(-0.04, 0.02, 0.5), fork], 0.035)
	const tips = [
		at(0.4, 0.1, 1.35),
		at(-0.34, 0.22, 1.4),
		at(0.08, -0.36, 1.32),
		at(0.02, 0.05, 1.66),
		at(-0.2, -0.2, 1.58),
		at(0.22, 0.3, 1.56),
	]
	for (const tip of tips)
		limb(
			[
				fork,
				fork
					.clone()
					.lerp(tip, 0.5)
					.add(at(0, 0, -0.05)),
				tip,
			],
			0.016
		)

	const leaves = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), leaf, LEAVES)
	const pose = new T.Object3D()
	const seats = Array.from({ length: LEAVES }, (_, i) => {
		const tip = tips[i % tips.length]!
		const angle = noise(i) * Math.PI * 2
		const height = noise(i + 500) * 2 - 1
		const reach = 0.29 * Math.cbrt(noise(i + 900))
		const flat = Math.sqrt(1 - height * height) * reach
		return {
			x: tip.x + Math.cos(angle) * flat,
			y: tip.y + Math.sin(angle) * flat,
			z: tip.z + height * reach * 0.8,
			size: 0.018 + noise(i + 1300) * 0.022,
			delay: noise(i + 1700) * 0.5,
		}
	})
	leaves.frustumCulled = false
	group.add(leaves)

	const grow = (age: number, time: number) => {
		const up = 1 - (1 - clamp(age / 2.6)) ** 3
		group.scale.setScalar(Math.max(0.001, up))
		seats.forEach(({ x, y, z, size, delay }, i) => {
			const open = 1 - (1 - clamp((age - 1 - delay * 2) / 1.2)) ** 3
			const sway = Math.sin(time * 0.9 + x * 3 + z * 2) * 0.012 * z
			pose.position.set(x + sway, y, z)
			pose.rotation.set(i, i * 2, 0)
			pose.scale.set(size * open, size * open, size * 0.45 * open)
			pose.updateMatrix()
			leaves.setMatrixAt(i, pose.matrix)
		})
		leaves.instanceMatrix.needsUpdate = true
	}

	return { group, grow }
}
