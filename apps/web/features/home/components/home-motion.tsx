import { useScenes, type Scene } from "@/core/motion/use-scene"

import { contactScene } from "../motion/contact-scene"
import { experienceScene } from "../motion/experience-scene"
import { handoffScene } from "../motion/handoff-scene"
import { invoicingScene } from "../motion/invoicing-scene"
import { notaryScene } from "../motion/notary-scene"
import { photosScene } from "../motion/photos-scene"
import { procurementScene } from "../motion/procurement-scene"
import { ragScene } from "../motion/rag-scene"
import { rulesScene } from "../motion/rules-scene"

const scenes: Scene[] = [
	handoffScene,
	ragScene,
	notaryScene,
	invoicingScene,
	procurementScene,
	experienceScene,
	photosScene,
	rulesScene,
	contactScene,
]

export function HomeMotion() {
	useScenes(".palux", scenes, { stillClass: "still" })
	return null
}
