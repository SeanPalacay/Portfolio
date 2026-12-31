import { findWords } from "../lib/find-words"
import { captionTop, type World } from "./world"

const STORAGE_KEY = "plx-find"
const SETTLE_MS = 180
const FADE_MS = 2600
const GLOW = 7
const UNREAD = "script,style,.sky,#find,#top,#foot,#luxpanel,#tv,[data-draft]"

type Passage = { text: string; nodes: { node: Text; from: number }[] }

function blockOf(node: Text) {
	const label = node.parentElement!.closest("text")
	if (label) return label
	let element = node.parentElement!
	while (element.parentElement && getComputedStyle(element).display.startsWith("inline")) {
		element = element.parentElement
	}
	return element
}

function readPage(root: HTMLElement) {
	const passages: Passage[] = []
	const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
	let block: Element | null = null
	while (walker.nextNode()) {
		const node = walker.currentNode as Text
		const parent = node.parentElement!
		if (parent.closest(UNREAD)) continue
		if (!parent.closest("#caps") && !parent.checkVisibility({ visibilityProperty: true })) continue
		const own = blockOf(node)
		if (own !== block) passages.push({ text: "", nodes: [] })
		block = own
		const passage = passages.at(-1)!
		passage.nodes.push({ node, from: passage.text.length })
		passage.text += node.data
	}
	return passages
}

function rangeOf({ nodes }: Passage, start: number, end: number) {
	const range = document.createRange()
	const first = nodes.findLast(({ from }) => from <= start)!
	const last = nodes.findLast(({ from }) => from < end)!
	range.setStart(first.node, start - first.from)
	range.setEnd(last.node, end - last.from)
	return range
}

const labelOf = (range: Range) => range.startContainer.parentElement!.closest<SVGElement>("text")

const elementOf = (range: Range) => range.startContainer.parentElement!

function placeOf(element: Element) {
	if (element.closest("#trip")) return "Introduction"
	const part = element.closest(".job") ?? element.closest("section")
	return part?.querySelector("h2, h3")?.textContent ?? ""
}

const isApart = (a: DOMRect, b: DOMRect) =>
	a.right < b.left || a.left > b.right || a.bottom < b.top || a.top > b.bottom

export function createSearch(world: World) {
	const { signal, root } = world
	const overlay = world.byId<HTMLDialogElement>("find")
	const input = overlay.querySelector("input")!
	const veil = world.byId("findveil")
	const words = world.byId("findwords")
	const status = world.byId("findstatus")
	const opener = world.byId<HTMLButtonElement>("findopen")
	const typing = world.byId<HTMLButtonElement>("findtyping")
	let ranges: Range[] = []
	let current = 0
	let outlined: SVGElement | null = null
	let origin = 0
	let start = 0
	let isWaiting = false
	let opensOnTyping = true
	let cancel = () => {}
	let stay = () => {}
	let holes = ""

	const paint = () => {
		outlined?.style.removeProperty("outline")
		const now = ranges[current]
		outlined = now ? labelOf(now) : null
		if (outlined) outlined.style.outline = `3px solid ${getComputedStyle(outlined).fill}`
		if (!("highlights" in CSS)) return
		CSS.highlights.delete("find")
		CSS.highlights.delete("find-now")
		if (!now) return
		CSS.highlights.set(
			"find",
			new Highlight(...ranges.filter(range => range !== now && !labelOf(range)))
		)
		if (!outlined) CSS.highlights.set("find-now", new Highlight(now))
	}

	const topOf = (range: Range) => {
		const element = elementOf(range)
		const caption = element.closest("#caps li")
		if (caption && !world.still) {
			return captionTop(world, world.caps.indexOf(caption))
		}
		const pane = element.closest<HTMLElement>(".pane")
		if (pane && getComputedStyle(pane.firstElementChild!).position === "sticky") {
			return pane.getBoundingClientRect().bottom + scrollY - innerHeight
		}
		const box = range.getBoundingClientRect()
		return box.top + box.height / 2 + scrollY - innerHeight * 0.27
	}

	const show = () => {
		paint()
		const range = ranges[current]
		if (!range) return
		status.textContent = `${current + 1} of ${ranges.length} in ${placeOf(elementOf(range))}`
		const top = topOf(range)
		const isNear = Math.abs(top - scrollY) < innerHeight * 1.2
		scrollTo({ top, behavior: isNear && !world.still ? "smooth" : "instant" })
		if (!isNear) {
			world.frame(() => {
				if (ranges[current] === range) scrollTo({ top: topOf(range), behavior: "instant" })
			})
		}
	}

	const look = () => {
		isWaiting = false
		const passages = readPage(root)
		const texts = passages.map(({ text }) => text)
		const found = findWords(texts, input.value)
		ranges = found.map(({ text, start, end }) => rangeOf(passages[text]!, start, end))
		const next = ranges.findIndex(range => topOf(range) >= origin - innerHeight * 0.27)
		current = Math.max(0, next)
		if (ranges.length === 0) {
			status.textContent = input.value.trim() ? "Not on this page" : ""
		}
		overlay.classList.toggle("none", ranges.length === 0 && input.value.trim() !== "")
		show()
	}

	const step = (by: number) => {
		cancel()
		if (isWaiting) look()
		if (ranges.length === 0) return
		current = (current + by + ranges.length) % ranges.length
		show()
		origin = topOf(ranges[current]!)
	}

	const light = () => {
		if (!overlay.open) return
		world.frame(light)
		const typed = words.getBoundingClientRect()
		const lit = ranges
			.filter(range => world.still || !elementOf(range).closest("#caps li:not(.on)"))
			.flatMap(range => [...(labelOf(range) ?? range).getClientRects()])
			.filter(box => box.bottom > 0 && box.top < innerHeight && isApart(box, typed))
			.map(
				({ left, top, width, height }) =>
					`M${left - GLOW} ${top - GLOW}h${width + GLOW * 2}v${height + GLOW * 2}h${-width - GLOW * 2}z`
			)
		const shape = `M0 0H${innerWidth}V${innerHeight}H0Z${lit.join("")}`
		if (shape === holes) return
		holes = shape
		veil.style.clipPath = `path(evenodd, "${shape}")`
	}

	const clear = () => {
		cancel()
		isWaiting = false
		ranges = []
		stay()
		paint()
	}

	const open = () => {
		if (!overlay.open) {
			clear()
			start = origin = scrollY
			input.value = ""
			status.textContent = ""
			overlay.classList.remove("none")
			overlay.showModal()
			world.frame(light)
		}
		input.focus({ preventScroll: true })
	}

	const leave = () => {
		if (!overlay.open) return
		clear()
		overlay.close()
		scrollTo({ top: start, behavior: "instant" })
	}

	const go = () => {
		cancel()
		if (isWaiting) look()
		const range = ranges[current]
		if (!range) return
		stay()
		overlay.close()
		elementOf(range).closest<HTMLElement>("a, button")?.focus({ preventScroll: true })
		scrollTo({ top: topOf(range), behavior: "instant" })
	}

	const fadeSoon = () => {
		stay()
		stay = world.after(FADE_MS, () => {
			if (document.activeElement !== input) return
			if (ranges.length > 0) go()
			else leave()
		})
	}

	const label = () => typing.setAttribute("aria-pressed", String(opensOnTyping))
	try {
		opensOnTyping = localStorage.getItem(STORAGE_KEY) !== "off"
	} catch {
		opensOnTyping = true
	}
	label()

	window.addEventListener(
		"keydown",
		event => {
			const { key, target } = event
			if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return
			if (key === "Escape") return clear()
			if (target instanceof Element && target.closest("input,textarea,select,[contenteditable]"))
				return
			if (key.length !== 1 || key === " " || (!overlay.open && !opensOnTyping)) return
			open()
			if (key === "/") event.preventDefault()
		},
		{ signal }
	)
	window.addEventListener(
		"pointerdown",
		() => {
			if (!overlay.open) clear()
		},
		{ signal }
	)
	overlay.addEventListener(
		"keydown",
		event => {
			const { key } = event
			if (key === "Escape") {
				event.preventDefault()
				event.stopPropagation()
				leave()
			} else if (key === "ArrowDown" || key === "ArrowUp") {
				event.preventDefault()
				step(key === "ArrowDown" ? 1 : -1)
				fadeSoon()
			} else if (key === "Enter" && event.target === input && !event.isComposing) {
				event.preventDefault()
				go()
			}
		},
		{ signal }
	)
	overlay.addEventListener(
		"cancel",
		event => {
			event.preventDefault()
			leave()
		},
		{ signal }
	)
	overlay.addEventListener(
		"click",
		event => {
			if (event.target instanceof Element && event.target.closest("button, input")) return
			if (ranges.length > 0) go()
			else leave()
		},
		{ signal }
	)
	overlay.addEventListener("submit", event => event.preventDefault(), { signal })
	input.addEventListener(
		"input",
		() => {
			cancel()
			isWaiting = true
			cancel = world.after(SETTLE_MS, look)
			fadeSoon()
		},
		{ signal }
	)
	opener.addEventListener("click", open, { signal })
	world.byId("findback").addEventListener("click", () => step(-1), { signal })
	world.byId("findnext").addEventListener("click", () => step(1), { signal })
	world.byId("findclose").addEventListener("click", leave, { signal })
	typing.addEventListener(
		"click",
		() => {
			opensOnTyping = !opensOnTyping
			label()
			try {
				localStorage.setItem(STORAGE_KEY, opensOnTyping ? "on" : "off")
			} catch {
				return
			}
		},
		{ signal }
	)
	world.onEnd(() => {
		clear()
		overlay.close()
	})
}
