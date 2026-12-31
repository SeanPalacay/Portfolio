import { SignedInLine } from "./signed-in-line"
import { ToggleIcon } from "./toggle-icon"

export function ContactSection({ name }: { name: string | null }) {
	return (
		<section id="contact" className="band night">
			<svg className="mark" viewBox="-40 -40 890 1021" aria-hidden="true" />
			<div className="in">
				<h2>Let’s talk</h2>
				<p className="mail">
					<a href="mailto:jethroyacalap@gmail.com">jethroyacalap@gmail.com</a>
				</p>
				<p className="else">
					<a href="https://www.linkedin.com/in/seanpalacay23">LinkedIn</a>
					<a href="https://github.com/SeanPalacay">GitHub</a>
				</p>
				<p className="credits">
					Earth maps: NASA. Music made for this page. Piano recordings:{" "}
					<a href="https://archive.org/details/SalamanderGrandPianoV3">Salamander Grand Piano</a> by
					Alexander Holm, <a href="https://creativecommons.org/licenses/by/3.0/">CC BY 3.0</a>,
					edited. Key sounds: <a href="https://github.com/tplai/kbsim">kbsim</a> by Thomas Lai,{" "}
					<a href="/portfolio/keys-license.txt">MIT</a>.
				</p>
				<p>
					<button className="toggle keysnd on" type="button" aria-label="Turn key sounds off">
						<ToggleIcon shape="keys" />
					</button>
				</p>
				{name !== null && <SignedInLine name={name} />}
			</div>
		</section>
	)
}
