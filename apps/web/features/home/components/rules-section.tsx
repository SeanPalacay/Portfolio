import type { ReactNode } from "react"

const CROSS = "M-9 -9L9 9M9 -9L-9 9"

const steps: { title: string; text: string; drawing: ReactNode }[] = [
	{
		title: "A mistake repeats",
		text: "Written by a person or by AI",
		drawing: [30, 90, 150].map(x => (
			<g key={x} transform={`translate(${x} 60)`}>
				<path data-part="mistake" d={CROSS} />
			</g>
		)),
	},
	{
		title: "Review catches it",
		text: "We agree on the right way",
		drawing: (
			<g transform="translate(90 60)">
				<path d={CROSS} />
				<circle data-part="ring" pathLength="1" r="34" transform="rotate(-90)" />
			</g>
		),
	},
	{
		title: "It becomes a check",
		text: "A lint rule or an automated test",
		drawing: (
			<>
				<path strokeDasharray="3 7" d="M6 60H62" />
				<g transform="translate(84 60)">
					<path data-part="stopped" d={CROSS} />
				</g>
				<path data-part="wall" strokeWidth="12" d="M126 6V114" />
			</>
		),
	},
	{
		title: "The template keeps it",
		text: "New projects start with the check",
		drawing: [0, 62, 124].map(x => (
			<g key={x} transform={`translate(${x} 0)`}>
				<g data-part="project">
					<path d="M8 32H52V88H8Z" />
					<path strokeWidth="12" d="M52 26V94" />
				</g>
			</g>
		)),
	},
]

export function RulesSection() {
	return (
		<section id="how" className="band">
			<div className="in">
				<div className="open">
					<h2>Fix it once, then make it a rule</h2>
					<p>
						This is how I run a codebase. If the same mistake keeps coming up in code review, I
						don’t want people or AI to just remember it. I turn it into a check that runs every
						time.
					</p>
				</div>
				<ol className="loop">
					{steps.map(({ title, text, drawing }) => (
						<li key={title}>
							<svg viewBox="0 0 190 120" aria-hidden="true">
								{drawing}
							</svg>
							<h3>{title}</h3>
							<p>{text}</p>
						</li>
					))}
				</ol>
				<div className="two">
					<div>
						<h3>Turbo Template, TypeScript</h3>
						<p>
							Core contributor. It comes with user access rules, a permanent activity log,
							protection from double submits, rate limits and guardrails for code written by AI.
						</p>
						<p>Quanby’s e-invoicing system started from it.</p>
					</div>
					<div>
						<h3>Turbo Template, Laravel</h3>
						<p>
							I built this one alone. It has a Laravel 12 API with web and mobile apps, secure
							sign-in, access rules and more than 50 automated tests.
						</p>
						<p>Next.js for web, Flutter for mobile.</p>
					</div>
				</div>
				<p className="talk">
					Lauren Tan makes a similar case in her 2026 talk,{" "}
					<a href="https://ai.engineer/talks/O_zcc6Xl12g-all-code-is-slop-except-mine">
						All Code Is Slop (Except Mine)
					</a>
					.
				</p>
			</div>
		</section>
	)
}
