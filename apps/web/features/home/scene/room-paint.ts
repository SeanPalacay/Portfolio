import { Color } from "three"

/** What each part of the room is made of, in the order of the numbers in room-paint-2.bin, and how much light it returns. */
const PAINTS = (
	[
		["#d8d8d8", 0.9], // plain
		["#55524f", 0.3], // floor
		["#4a4846", 0.24],
		["#605d5a", 0.36],
		["#38383a", 0.24], // walls
		["#e9e9e9", 0.95], // cut edges
		["#3d3c3d", 0.24], // slats
		["#39393b", 0.3], // wardrobe
		["#f1f0ee", 0.95], // door
		["#c9c9cc", 0.8], // brass
		["#f2f2f2", 0.85], // window, fan
		["#4f8a3f", 0.85], // leaves
		["#f3f2f0", 0.95], // pots
		["#3f3f42", 0.42], // office chair
		["#f3f1ee", 1.55], // desk and shelves
		["#4a4a4d", 0.55], // metal
		["#c0453a", 0.7], // books
		["#f0efec", 1],
		["#3a3a3d", 0.3],
		["#8c8c90", 0.7],
		["#f6f5f2", 1],
		["#38383c", 0.07], // blanket
		["#3a393b", 0.2], // bed
		["#f4f3f1", 0.8], // sheet
		["#38383b", 0.12], // cushion
		["#f3f2ef", 1.25], // armchair
		["#f6f5f3", 0.95], // pillows
		["#efece7", 1.35], // rug
		["#f3f1ee", 1.5], // cabinet
		["#f4f4f4", 1], // mug
		["#323234", 0.09], // rug border
	] as const
).map(([paint, share]) => {
	const color = new Color(paint)
	const light = 0.2126 * color.r + 0.7152 * color.g + 0.0722 * color.b
	return color.multiplyScalar(share / light).toArray()
})

const BLANKET = 21

export function paintVertices(paints: Uint8Array) {
	const colors = new Float32Array(paints.length * 3)
	paints.forEach((paint, i) => colors.set(PAINTS[paint] ?? PAINTS[0]!, i * 3))
	return colors
}

export const findBlanket = (paints: Uint8Array) =>
	Float32Array.from(paints, paint => (paint === BLANKET ? 1 : 0))

/** Lamps are warm at night, and bright spots lose their color like they do in a photo. */
export const PAINT_LIGHT = `
float light = diffuseColor.r;
vec3 paint = mix(mix(vColor, vec3(.92), blanket * linen), vec3(1.), smoothstep(.45, 1., light) * .55);
diffuseColor.rgb = light * paint * mix(vec3(1.42, 1.32, 1.2), vec3(1.01, 1., .985), day);`
