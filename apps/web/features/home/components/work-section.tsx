import type { ReactNode } from "react"

import {
	InvoicingDrawing,
	ProcurementDrawing,
	RagFactoryDrawing,
	SignedDocumentDrawing,
} from "./work-drawings"

type Project = {
	title: string
	tech: string
	drawing: ReactNode
	need: string
	built: string
	result: ReactNode
}

const projects: Project[] = [
	{
		title: "RAG Factory, AI chatbots that answer from documents",
		tech: "RAG, Python, FastAPI, NestJS, Next.js, PostgreSQL, LangGraph",
		drawing: <RagFactoryDrawing />,
		need: "Government clients needed chatbots that answer from their own documents.",
		built:
			"I designed and built RAG Factory, a reusable template for making them. It searches by meaning and by exact words, reranks the results, and has tests and cost limits built in.",
		result: "Used to launch government chatbots.",
	},
	{
		title: "E-notary platform and QSign",
		tech: "Flutter, digital certificates, HyperVerge, PayMongo, GCash, Maya",
		drawing: <SignedDocumentDrawing />,
		need: "Legal documents need checked identities and signatures that still hold up years later.",
		built:
			"A notarization platform on web and mobile. I built QSign, the e-signature system behind it, and the work included ID checks and payments.",
		result: (
			<>
				<a href="https://philstarlife.com/news-and-views/113380-how-to-get-documents-e-notarized">
					Accredited by the Supreme Court
				</a>{" "}
				of the Philippines as an e-notarization provider.
			</>
		),
	},
	{
		title: "E-invoicing app for phones",
		tech: "Flutter, NestJS, PostgreSQL",
		drawing: <InvoicingDrawing />,
		need: "Businesses need to issue proper invoices from a phone, even when the connection drops.",
		built:
			"An Android and iOS app to create, send and track invoices. I started the app and built offline drafts and sync, credit memos and payment collection.",
		result: (
			<>
				Made for <a href="https://invoices.ph">invoices.ph</a>, which says it is one of the first 10
				BIR-accredited e-invoicing providers in the Philippines.
			</>
		),
	},
	{
		title: "Government procurement system",
		tech: "Approval workflows, vendor management, document tracking",
		drawing: <ProcurementDrawing />,
		need: "Government bidding involved many approvals, vendors and documents.",
		built:
			"One platform for automatic approvals, vendor records and document tracking. I also presented it in person to a government office.",
		result: "The procurement cycle went from about 30 days to about 7.",
	},
]

export function WorkSection() {
	return (
		<section id="work" className="band">
			<div className="in">
				<h2>Selected work</h2>
				<p className="note">
					Built with the team at Quanby Solutions. The pictures are illustrations, not screenshots,
					because these are client systems.
				</p>
				{projects.map(({ title, tech, drawing, need, built, result }) => (
					<article key={title} className="job">
						{drawing}
						<div className="txt">
							<div>
								<h3>{title}</h3>
								<p className="tech">{tech}</p>
							</div>
							<dl>
								<div>
									<dt>The need</dt>
									<dd>{need}</dd>
								</div>
								<div>
									<dt>What we built</dt>
									<dd>{built}</dd>
								</div>
								<div>
									<dt>Result</dt>
									<dd>{result}</dd>
								</div>
							</dl>
						</div>
					</article>
				))}
			</div>
		</section>
	)
}
