function Icon({ d }: { d: string }) {
	return (
		<svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
			<path d={d} />
		</svg>
	)
}

export function SearchButton() {
	return (
		<button
			id="findopen"
			type="button"
			aria-label="Search this page"
			title="Search this page, or just start typing"
			aria-haspopup="dialog"
		>
			<Icon d="M10.5 4a6.5 6.5 0 1 1 0 13a6.5 6.5 0 0 1 0-13M15.2 15.2L20.5 20.5" />
		</button>
	)
}

export function SiteSearch() {
	return (
		<dialog id="find" aria-label="Search this page">
			<div id="findveil" />
			<form role="search">
				<div id="findwords">
					<input
						type="text"
						aria-label="Word to find"
						placeholder="type a word"
						autoComplete="off"
						autoCapitalize="off"
						spellCheck={false}
						enterKeyHint="go"
					/>
					<p id="findstatus" role="status" />
					<div className="tools">
						<button id="findback" className="toggle" type="button" aria-label="Previous match">
							<Icon d="M6 14.5L12 8.5L18 14.5" />
						</button>
						<button id="findnext" className="toggle" type="button" aria-label="Next match">
							<Icon d="M6 9.5L12 15.5L18 9.5" />
						</button>
						<button id="findclose" className="toggle" type="button" aria-label="Cancel search">
							<Icon d="M6 6L18 18M18 6L6 18" />
						</button>
					</div>
					<button id="findtyping" type="button" aria-pressed="true">
						Open when I type
					</button>
				</div>
			</form>
		</dialog>
	)
}
