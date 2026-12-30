import { AboutSection } from "./about-section"
import { ContactSection } from "./contact-section"
import { ExperienceSection } from "./experience-section"
import { IntroSection } from "./intro-section"
import { PeopleSection } from "./people-section"
import { RulesSection } from "./rules-section"
import { SceneRoot } from "./scene-root"
import { SkillsSection } from "./skills-section"
import { WorkSection } from "./work-section"

import "../landing.css"

/** `name` is the signed-in person, or null for a visitor. */
export function LandingPage({ name }: { name: string | null }) {
	return (
		<SceneRoot>
			<IntroSection />
			<main>
				<WorkSection />
				<RulesSection />
				<SkillsSection />
				<ExperienceSection />
				<PeopleSection />
				<AboutSection />
				<ContactSection name={name} />
			</main>
		</SceneRoot>
	)
}
