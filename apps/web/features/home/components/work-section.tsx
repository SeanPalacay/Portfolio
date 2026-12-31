import type { ReactNode } from "react"

import {
	InvoicingDrawing,
	ProcurementDrawing,
	RagFactoryDrawing,
	SignedDocumentDrawing,
} from "./work-drawings"

type Project = {
	id: string
	title: string
	tech: string
	outcome: string
	short: string
	drawing: ReactNode
	need: string
	built: string
	result: ReactNode
}

const projects: Project[] = [
	{
		id: "rag",
		title: "RAG Factory, AI chatbots that answer from documents",
		tech: "RAG, Python, FastAPI, NestJS, Next.js, PostgreSQL, LangGraph",
		outcome: "Government chatbots, launched",
		short: "RAG Factory",
		drawing: <RagFactoryDrawing />,
		need: "Government clients needed chatbots that answer from their own documents.",
		built:
			"I designed and built RAG Factory, a reusable template for making them. It searches by meaning and by exact words, reranks the results, and has tests and cost limits built in.",
		result: "Used to launch government chatbots.",
	},
	{
		id: "notary",
		title: "E-notary platform and QSign",
		tech: "Flutter, digital certificates, HyperVerge, PayMongo, GCash, Maya",
		outcome: "Accredited by the Supreme Court",
		short: "E-notary platform and QSign",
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
		id: "invoicing",
		title: "E-invoicing app for phones",
		tech: "Flutter, NestJS, PostgreSQL",
		outcome: "Invoices, even with no signal",
		short: "E-invoicing app",
		drawing: <InvoicingDrawing />,
		need: "Businesses need to issue proper invoices from a phone, even when the connection drops.",
		built:
			"An Android and iOS app to create, send and track invoices. I started the app and built offline drafts and sync, credit memos and payment collection.",
		result: "One of our own products at Quanby.",
	},
	{
		id: "procurement",
		title: "Government procurement system",
		tech: "Approval workflows, vendor management, document tracking",
		outcome: "About 30 days, down to about 7",
		short: "Government procurement system",
		drawing: <ProcurementDrawing />,
		need: "Government bidding involved many approvals, vendors and documents.",
		built:
			"One platform for automatic approvals, vendor records and document tracking. I also presented it in person to a government office.",
		result: "The procurement cycle went from about 30 days to about 7.",
	},
]

export function WorkSection() {
	return (
		<section id="work">
			<div className="handoff">
				<div className="sheet" data-sheet>
					<div className="in">
						<h2>Selected work</h2>
						<ol className="index">
							{projects.map(({ id, outcome, short }) => (
								<li key={id}>
									<a href={`#${id}`}>
										<b>{outcome}</b>
										<span>{short}</span>
									</a>
								</li>
							))}
						</ol>
						<p className="note">
							Built with the team at Quanby Solutions. The pictures are illustrations, not
							screenshots, to keep client information private.
						</p>
					</div>
				</div>
			</div>
			{projects.map(({ id, title, tech, drawing, need, built, result }) => (
				<article key={id} id={id} className={`job ${id}`}>
					<div className="in">
						<div className="pane">
							<div className="held">
								<div className="head">
									<h3>{title}</h3>
									<p className="result">{result}</p>
								</div>
								{drawing}
							</div>
						</div>
						<div className="story">
							<div>
								<h4>The need</h4>
								<p>{need}</p>
							</div>
							<div>
								<h4>What we built</h4>
								<p>{built}</p>
							</div>
							<p className="tech">{tech}</p>
						</div>
					</div>
				</article>
			))}
		</section>
	)
}
