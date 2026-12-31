import Image from "next/image"

const skills = [
	{
		title: "AI in real products",
		text: "Chatbots and assistants with OpenAI, Anthropic and Gemini, with answer testing, tracing and spending limits.",
	},
	{
		title: "Full systems, from scratch",
		text: "Requirements, database, back end, web and mobile, with NestJS, Laravel, FastAPI, Next.js, React and Flutter.",
	},
	{
		title: "Payments, identity and signatures",
		text: "Xendit, PayMongo, online ID checks and secure e-signatures.",
	},
	{
		title: "Safe releases",
		text: "Automated tests, security scans and AWS deployment. I also patched two critical Next.js security flaws.",
	},
]

export function SkillsSection() {
	return (
		<section id="do" className="band night">
			<div className="in">
				<h2>What I can do</h2>
				<Image
					className="stack"
					src="/portfolio/stack-2.svg"
					data-still="/portfolio/stack-still.png"
					width={1200}
					height={560}
					alt="My tools, shown as three orbits around the PLX logo. Strongest: Next.js, NestJS, TypeScript and React. Then Python, FastAPI, Laravel, PostgreSQL, Redis and Anthropic. Then Docker, GitHub Actions, Vercel, Flutter, Tailwind, Node.js, Prisma and Supabase."
				/>
				<ul>
					{skills.map(({ title, text }) => (
						<li key={title}>
							<h3>{title}</h3>
							<p>{text}</p>
						</li>
					))}
				</ul>
			</div>
		</section>
	)
}
