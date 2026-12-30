const shapes = {
	record: (
		<g className="disc">
			<circle cx="12" cy="12" r="9.25" />
			<path d="M6.5 12A5.5 5.5 0 0 1 12 6.5M17.5 12A5.5 5.5 0 0 1 12 17.5" />
			<circle cx="12" cy="12" r="1.75" fill="currentColor" />
		</g>
	),
	music: (
		<>
			<path d="M9 17.5V5.5L19.5 3.5V15.5" />
			<circle cx="6.25" cy="17.5" r="2.75" />
			<circle cx="16.75" cy="15.5" r="2.75" />
		</>
	),
	keys: (
		<>
			<rect x="2.25" y="5.5" width="19.5" height="13" rx="2.5" />
			<path d="M6.25 9.75h.01M10.08 9.75h.01M13.92 9.75h.01M17.75 9.75h.01M8.5 14.5h7" />
		</>
	),
	motion: (
		<>
			<circle cx="15.5" cy="12" r="6" />
			<path d="M7 7.5H3.5M6 12H1.75M7 16.5H3.5" />
		</>
	),
}

/** Decorative: the button around it carries the name. The slash shows while that button is not `.on`. */
export function ToggleIcon({ shape }: { shape: keyof typeof shapes }) {
	return (
		<svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
			{shapes[shape]}
			<path className="slash slash-gap" d="M3 3L21 21" />
			<path className="slash" d="M3 3L21 21" />
		</svg>
	)
}
