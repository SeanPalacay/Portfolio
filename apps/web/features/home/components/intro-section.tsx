import { LogoSymbol } from "./logo-symbol"
import { ToggleIcon } from "./toggle-icon"

const RECORD_URL = "https://open.spotify.com/track/5TD9DWILo3k2FG7GmxyXML"

const captions = [
	{
		title: "I build AI for real work",
		text: "I build chatbots and assistants that answer from your own documents, with testing and spending limits built in.",
	},
	{
		title: "Systems people rely on",
		text: "I design systems for government and business. They handle approvals, control who can see what, and keep a record of every step.",
	},
	{
		title: "I lead and train developers",
		text: "I lead project teams and mentor aspiring developers, from their first tasks to code review.",
	},
	{
		title: "Apps that keep working",
		text: "I build web and mobile apps around how people really work. When the internet drops, they can keep going and sync later.",
	},
]

/** The ids below are the scene's handles (`features/home/scene/`). */
export function IntroSection() {
	return (
		<>
			<LogoSymbol />
			<section id="trip" aria-label="Introduction">
				<div id="stage">
					<canvas
						id="c"
						role="img"
						aria-label="A small black and white 3D room with a bed, desk, armchair and a city view. Scrolling moves into the computer screen."
					/>
					<canvas id="z" aria-hidden="true" />
					<a
						id="deck"
						href={RECORD_URL}
						target="_blank"
						rel="noopener noreferrer"
						aria-label="Play The End Of The World"
					/>
					<button id="luxhit" type="button" aria-label="Turn on the hologram" />
					<ol id="caps">
						<li className="on">
							<p id="count" role="timer" />
							<h1>
								PALUX<small>Sean Jethro Palacay</small>
							</h1>
							<p>
								Technical lead and full-stack engineer. I build AI apps and business systems for
								government agencies, companies and international clients.
							</p>
							<div className="go">
								<a href="#work">See the work</a>
								<a href="mailto:jethroyacalap@gmail.com">Email me</a>
							</div>
						</li>
						{captions.map(({ title, text }) => (
							<li key={title}>
								<h2>{title}</h2>
								<p>{text}</p>
							</li>
						))}
					</ol>
					<div id="last" aria-hidden="true" />
					<div id="foot">
						<div id="bar">
							<i />
						</div>
						<button
							id="song"
							className="toggle"
							type="button"
							aria-label="Play The End Of The World"
						>
							<ToggleIcon shape="record" />
						</button>
						<button id="snd" className="toggle on" type="button" aria-label="Turn music off">
							<ToggleIcon shape="music" />
						</button>
						<button className="toggle keysnd on" type="button" aria-label="Turn key sounds off">
							<ToggleIcon shape="keys" />
						</button>
						<button id="hint" className="toggle on" type="button" aria-label="Turn motion off">
							<ToggleIcon shape="motion" />
						</button>
					</div>
				</div>
			</section>
			<div id="dawn">
				<canvas id="party" aria-hidden="true" width="1" height="1" />
				<p id="greeting" className="sr-only" role="status" />
			</div>
			<canvas id="ring" aria-hidden="true" width="1" height="1" hidden />
			<div id="hole" aria-hidden="true" hidden />
			<button id="sound" type="button" hidden>
				Turn on the sound
			</button>
			<div id="tv" role="region" aria-label="Now playing" hidden>
				<div />
				<button
					id="tvoff"
					className="toggle"
					type="button"
					aria-label="Stop the record"
					title="Stop the record"
				>
					<svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
						<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" />
					</svg>
				</button>
			</div>
			<button
				id="sndoff"
				className="toggle on"
				type="button"
				aria-label="Turn music off"
				title="Turn music off"
				hidden
			>
				<ToggleIcon shape="music" />
			</button>
			<div id="luxpanel" role="group" aria-label="Lux">
				<canvas id="luxface" width="256" height="256" aria-hidden="true" hidden />
				<p id="luxsay" />
				<div id="luxtour" hidden>
					<div className="track" aria-hidden="true">
						<i id="luxbar" />
					</div>
					<span id="luxstep" />
					<button type="button" id="luxskip">
						Skip tour
					</button>
					<button type="button" id="luxnext">
						Next
					</button>
				</div>
				<div id="luxasks" hidden>
					<button type="button" id="luxgo" data-ask="go" hidden>
						Take me there
					</button>
					<button type="button" data-ask="tour">
						Take the tour <span>16 stops</span>
					</button>
					<button type="button" data-ask="who">
						Who is he?
					</button>
					<button type="button" data-ask="built">
						What has he built?
					</button>
					<button type="button" data-ask="reach">
						How do I reach him?
					</button>
				</div>
				<button type="button" id="luxstop" aria-label="Stop Lux" title="Stop Lux">
					<svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
						<path d="M6 6L18 18M18 6L6 18" />
					</svg>
				</button>
			</div>
		</>
	)
}
