import { clamp } from "../scene/world"

type Drawn = HTMLElement | SVGElement

export const between = (from: number, to: number, value: number) =>
	clamp((value - from) / (to - from))

export const pageTop = (element: Element) => element.getBoundingClientRect().top + window.scrollY

export const all = <T extends Element = HTMLElement>(root: ParentNode, selector: string) =>
	Array.from(root.querySelectorAll<T>(selector))

export function remember(elements: readonly Element[], ...attributes: string[]) {
	const names = ["style", ...attributes]
	const before = elements.map(element => names.map(name => element.getAttribute(name)))
	return () => {
		elements.forEach((element, index) =>
			names.forEach((name, position) => {
				const value = before[index]![position]
				if (typeof value === "string") element.setAttribute(name, value)
				// Chrome leaves an empty `style` behind unless it is read before it is removed.
				else if (element.hasAttribute(name)) element.removeAttribute(name)
			})
		)
	}
}

export const fade = (element: Drawn, opacity: number) => {
	element.style.opacity = `${opacity}`
}

const DIM = 0.5

export const light = (element: Drawn, progress: number) => fade(element, DIM + (1 - DIM) * progress)

export function drawLine(line: Drawn, progress: number) {
	line.style.strokeDasharray = progress < 1 ? "1 1" : "none"
	line.style.strokeDashoffset = `${1 - progress}`
	fade(line, progress > 0 ? 1 : 0)
}
