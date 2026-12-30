import type { ReactNode } from "react"

const roles: { when: string; what: string; where: ReactNode }[] = [
	{
		when: "Nov 2023 to present",
		what: "Technical Lead, Software Engineer III",
		where: (
			<>
				<a href="https://quanbyit.com/about">Quanby Solutions</a>. Leads project teams, trains OJTs
				and interns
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
		<section id="exp" className="band night">
			<div className="in">
				<h2>Experience</h2>
				{roles.map(({ when, what, where }) => (
					<div key={what} className="row">
						<span>{when}</span>
						<b>{what}</b>
						<span>{where}</span>
					</div>
				))}
			</div>
		</section>
	)
}
