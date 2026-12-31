import type { ReactNode } from "react"

const roles: { when: string; what: string; where: ReactNode }[] = [
	{
		when: "Nov 2023 to present",
		what: "Technical Lead, Software Engineer III",
		where: (
			<>
				<a href="https://quanbyit.com/about">Quanby Solutions</a>. Leads project teams and mentors
				aspiring developers
			</>
		),
	},
	{
		when: "2021 to present",
		what: "Freelance software developer",
		where: "Web and mobile apps for clients",
	},
	{
		when: "2024 to 2025",
		what: "Director for Creatives",
		where: "DEVCON Legazpi, tech community",
	},
	{
		when: "2026 to 2028, expected",
		what: "Master of Information Systems",
		where: "University of the Philippines",
	},
	{
		when: "2020 to 2024",
		what: "BS Computer Science, Cum Laude",
		where: "Bicol University",
	},
]

export function ExperienceSection() {
	return (
		<section id="exp" className="band">
			<div className="in">
				<h2>Experience</h2>
				<div className="spine">
					<i aria-hidden="true" />
					<i aria-hidden="true" data-line />
					<ol>
						{roles.map(({ when, what, where }) => (
							<li key={what} className="row" data-role>
								<h3>{what}</h3>
								<p>{where}</p>
								<p className="when">{when}</p>
							</li>
						))}
					</ol>
				</div>
			</div>
		</section>
	)
}
