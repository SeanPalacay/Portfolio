import Image from "next/image"

type Photo = {
	name: string
	layout: string
	width: number
	height: number
	alt: string
	title: string
	text: string
}

const photos: Photo[] = [
	{
		name: "certificate",
		layout: "f6 half",
		width: 1500,
		height: 998,
		alt: "Sean on a rooftop with three students, holding a framed certificate of appreciation with his name on it",
		title: "Thanked for mentoring students",
		text: "A computer engineering department gave me this certificate in March 2026 for guiding its fourth-year students during their OJT.",
	},
	{
		name: "interns",
		layout: "f6 half",
		width: 1300,
		height: 846,
		alt: "A group of software development trainees holding their certificates of completion",
		title: "OJT trainees at Quanby",
		text: "Software development trainees with their certificates of completion.",
	},
	{
		name: "presenting",
		layout: "f4 tall",
		width: 900,
		height: 1337,
		alt: "Sean speaking into a microphone in front of a banner",
		title: "Presenting the procurement system",
		text: "Showing a government office how the system works.",
	},
	{
		name: "explaining",
		layout: "f4",
		width: 1200,
		height: 723,
		alt: "Sean talking to two visitors beside a Quanby Legal banner",
		title: "Explaining e-notarization",
		text: "Talking with visitors at the Quanby Legal booth.",
	},
	{
		name: "booth",
		layout: "f4",
		width: 1200,
		height: 786,
		alt: "Sean at an event booth, smiling while a guest reads a card",
		title: "ECCP members meeting, 2026",
		text: "Meeting guests at the Quanby booth.",
	},
	{
		name: "court",
		layout: "f4",
		width: 1200,
		height: 650,
		alt: "Sean with a group inside a session hall with the seal of the Supreme Court of the Philippines",
		title: "At the Supreme Court",
		text: "With the group during a visit.",
	},
	{
		name: "catalyst",
		layout: "f4",
		width: 1200,
		height: 737,
		alt: "Sean on stage holding a certificate, with seven other people",
		title: "Catalyst, 2026",
		text: "Receiving a certificate on stage.",
	},
	{
		name: "notarioph",
		layout: "f6",
		width: 1500,
		height: 637,
		alt: "The NotarioPH team in matching shirts in front of a NotarioPH screen",
		title: "NotarioPH by QLegal",
		text: "With the team at an event for the e-notary platform.",
	},
	{
		name: "visit",
		layout: "f6",
		width: 1300,
		height: 628,
		alt: "Sean with a group under the sign of the Cybercrime Investigation and Coordinating Center",
		title: "Cybercrime Investigation and Coordinating Center",
		text: "With the group during a visit.",
	},
]

export function PeopleSection() {
	return (
		<section id="people" className="band">
			<div className="in">
				<h2>Training, talks and events</h2>
				<p className="note">
					I train OJTs and interns, and I meet the people who use what we build.
				</p>
				<div className="grid">
					{photos.map(({ name, layout, width, height, alt, title, text }) => (
						<figure key={name} className={layout}>
							<div className="ph">
								<Image
									src={`/portfolio/photos/${name}.webp`}
									width={width}
									height={height}
									sizes={
										layout.startsWith("f6")
											? "(max-width: 820px) 92vw, 46vw"
											: "(max-width: 820px) 92vw, 30vw"
									}
									alt={alt}
								/>
							</div>
							<figcaption>
								<b>{title}</b>
								{text}
							</figcaption>
						</figure>
					))}
				</div>
			</div>
		</section>
	)
}
