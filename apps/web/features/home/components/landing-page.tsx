import { AboutSection } from "./about-section"
import { ContactSection } from "./contact-section"
import { ExperienceSection } from "./experience-section"
import { HomeMotionLoader } from "./home-motion-loader"
import { IntroSection } from "./intro-section"
import { PeopleSection } from "./people-section"
import { RulesSection } from "./rules-section"
import { SceneRoot } from "./scene-root"
import { SiteNav } from "./site-nav"
import { SiteSearch } from "./site-search"
import { SkillsSection } from "./skills-section"
import { SuiteSection } from "./suite-section"
import { WorkSection } from "./work-section"

import "../landing.css"

/** `name` is the signed-in person, or null for a visitor. */
export function LandingPage({ name }: { name: string | null }) {
	return (
		<SceneRoot>
			<SiteNav />
			<SiteSearch />
			<IntroSection />
			<main>
				<WorkSection />
				<SuiteSection />
				<ExperienceSection />
				<PeopleSection />
				<RulesSection />
				<SkillsSection />
				<AboutSection />
				<ContactSection name={name} />
			</main>
			<HomeMotionLoader />
		</SceneRoot>
	)
}
