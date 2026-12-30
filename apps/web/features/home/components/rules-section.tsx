const steps = [
	{ title: "A mistake repeats", text: "Written by a person or by AI" },
	{ title: "Review catches it", text: "We agree on the right way" },
	{ title: "It becomes a check", text: "A lint rule or an automated test" },
	{ title: "The template keeps it", text: "New projects start with the check" },
]

export function RulesSection() {
	return (
		<section id="how" className="band night">
			<div className="in">
				<h2>Fix it once, then make it a rule</h2>
				<p className="lead">
					This is how I run a codebase. If the same mistake keeps coming up in code review, I don’t
					want people or AI to just remember it. I turn it into a check that runs every time.
				</p>
				<ol className="loop">
					{steps.map(({ title, text }) => (
						<li key={title}>
							<b>{title}</b>
							<span>{text}</span>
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
