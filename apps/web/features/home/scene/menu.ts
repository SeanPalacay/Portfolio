import type { World } from "./world"

const LINK_OF: Record<string, string> = {
	work: "work",
	suite: "work",
	exp: "exp",
	people: "exp",
	how: "about",
	do: "about",
	about: "about",
	contact: "contact",
}

const LIGHT_BANDS = ".handoff, .job.notary, #exp, #how"
const GRAY_BANDS = ".job.invoicing, #suite, #about"

export function createMenu(world: World) {
	const top = world.byId("top")
	const links = [...top.querySelectorAll<HTMLAnchorElement>("a")]

	const handoff = world.root.querySelector(".handoff")
	let band: Element = world.trip
	let isLeaving = false

	const paint = () => {
		if (band === world.trip) top.dataset.tone = isLeaving ? "dark" : "stage"
		else if (band.matches(GRAY_BANDS)) top.dataset.tone = "gray"
		else top.dataset.tone = band.matches(LIGHT_BANDS) ? "light" : "dark"
	}

	const watch = (elements: Iterable<Element>, line: number, enter: (element: Element) => void) => {
		const observer = new IntersectionObserver(
			entries => {
				for (const entry of entries) if (entry.isIntersecting) enter(entry.target)
			},
			{ rootMargin: `${-line}% 0px ${line - 100}% 0px` }
		)
		for (const element of elements) observer.observe(element)
		world.onEnd(() => observer.disconnect())
	}

	watch(world.root.querySelectorAll("#trip, .handoff, .job, .band"), 4, element => {
		band = element
		paint()
	})
	const leaving = new IntersectionObserver(([entry]) => {
		isLeaving = entry?.isIntersecting ?? false
		paint()
	})
	if (handoff) leaving.observe(handoff)
	world.onEnd(() => leaving.disconnect())
	watch(world.root.querySelectorAll("#trip, main > section"), 45, element => {
		for (const link of links) {
			if (link.hash === `#${LINK_OF[element.id]}`) link.setAttribute("aria-current", "true")
			else link.removeAttribute("aria-current")
		}
	})
}
