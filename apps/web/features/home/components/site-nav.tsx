import { SearchButton } from "./site-search"

const links = [
	{ href: "#work", label: "Work" },
	{ href: "#exp", label: "Experience" },
	{ href: "#about", label: "About" },
	{ href: "#contact", label: "Contact" },
]

export function SiteNav() {
	return (
		<header id="top">
			<nav aria-label="Page sections">
				<b>
					<svg className="plx" viewBox="-4 -4 818 949" aria-hidden="true">
						<use href="#plx" />
					</svg>
					<span>PALUX</span>
				</b>
				{links.map(({ href, label }) => (
					<a key={href} href={href}>
						{label}
					</a>
				))}
			</nav>
			<SearchButton />
		</header>
	)
}
