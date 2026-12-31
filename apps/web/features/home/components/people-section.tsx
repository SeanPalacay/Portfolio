import Image from "next/image"

type Photo = {
	name: string
	width: number
	height: number
	alt: string
	title: string
	text: string
}

const leads: Photo[] = [
	{
		name: "speaking",
		width: 900,
		height: 1337,
		alt: "Sean speaking into a microphone at an event",
		title: "Presenting the procurement system",
		text: "Showing a government office how the system works.",
	},
	{
		name: "certificate",
		width: 1500,
		height: 998,
		alt: "Sean on a rooftop with three students, holding a framed certificate of appreciation with his name on it",
		title: "Thanked for mentoring students",
		text: "A computer engineering department gave me this certificate in March 2026 for guiding its fourth-year students during their OJT.",
	},
	{
		name: "interns",
		width: 1300,
		height: 846,
		alt: "A group of software development trainees holding their certificates of completion",
		title: "Aspiring developers at Quanby",
		text: "Software development trainees with their certificates of completion.",
	},
]

const more: Photo[] = [
	{
		name: "explaining",
		width: 1200,
		height: 723,
		alt: "Sean talking to two visitors beside a Quanby Legal banner",
		title: "Explaining e-notarization",
		text: "Talking with visitors at the Quanby Legal booth.",
	},
	{
		name: "booth",
		width: 1200,
		height: 786,
		alt: "Sean at an event booth, smiling while a guest reads a card",
		title: "ECCP members meeting, 2026",
		text: "Meeting guests at the Quanby booth.",
	},
	{
		name: "court",
		width: 1200,
		height: 650,
		alt: "Sean with a group inside a session hall with the seal of the Supreme Court of the Philippines",
		title: "At the Supreme Court",
		text: "With the group during a visit.",
	},
	{
		name: "catalyst",
		width: 1200,
		height: 737,
		alt: "Sean on stage holding a certificate, with seven other people",
		title: "Catalyst, 2026",
		text: "Receiving a certificate on stage.",
	},
	{
		name: "notarioph",
		width: 1500,
		height: 637,
		alt: "The NotarioPH team in matching shirts in front of a NotarioPH screen",
		title: "NotarioPH by QLegal",
		text: "With the team at an event for the e-notary platform.",
	},
]

function PhotoFigure({ photo, sizes }: { photo: Photo; sizes: string }) {
	const { name, width, height, alt, title, text } = photo
	return (
		<figure className={name}>
			<div className="ph">
				<Image
					src={`/portfolio/photos/${name}.webp`}
					width={width}
					height={height}
					sizes={sizes}
					alt={alt}
				/>
			</div>
			<figcaption>
				<b>{title}</b>
				{text}
			</figcaption>
		</figure>
	)
}

export function PeopleSection() {
	return (
		<section id="people" className="band night">
			<div className="in">
				<div className="leads">
					<div className="open">
						<h2>Training, talks and events</h2>
						<p>I mentor aspiring developers, and I meet the people who use what we build.</p>
					</div>
					{leads.map(photo => (
						<PhotoFigure
							key={photo.name}
							photo={photo}
							sizes="(max-width: 820px) 92vw, (max-width: 1440px) 54vw, 780px"
						/>
					))}
				</div>
				<div className="more">
					{more.map(photo => (
						<PhotoFigure
							key={photo.name}
							photo={photo}
							sizes="(max-width: 820px) 92vw, (max-width: 1440px) 46vw, 660px"
						/>
					))}
				</div>
			</div>
		</section>
	)
}
