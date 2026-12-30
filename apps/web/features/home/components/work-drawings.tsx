import { Fragment } from "react"
import Image from "next/image"

export function RagFactoryDrawing() {
	return (
		<>
			<Image
				className="art wide"
				src="/portfolio/rag-factory.svg"
				data-still="/portfolio/rag-factory-still.png"
				width={1200}
				height={470}
				alt="How RAG Factory works. A question goes through the app to vector search and full-text search. The results are combined and reranked, then the AI writes an answer with its source."
			/>
			<div
				className="pic flow small"
				role="img"
				aria-label="Diagram. A question goes to vector search and full-text search, the results are combined and reranked, then the answer is written."
			>
				<p>Question</p>
				<i />
				<div className="two">
					<p>Vector search</p>
					<p>Full-text search</p>
				</div>
				<i />
				<p>Combine results</p>
				<i />
				<p>Rerank</p>
				<i />
				<p className="a">Answer from the documents</p>
			</div>
		</>
	)
}

const SEAL_NOTCHES = Array.from({ length: 36 }, (_, index) => index * 10)

export function SignedDocumentDrawing() {
	return (
		<div className="pic sign">
			<svg viewBox="0 0 500 520" role="img" aria-label="Drawing of a signed and sealed document">
				<path d="M70 30H370L440 100V490H70Z" fill="#fff" />
				<path d="M370 30V100H440Z" fill="#bdbdbd" />
				<path
					d="M96 150H400M96 172H372M96 194H410M96 216H340M96 238H398M96 260H256"
					stroke="#8c8c8c"
					strokeWidth="5"
				/>
				<path d="M96 92H250" stroke="#080808" strokeWidth="13" />
				<path d="M96 440H270" stroke="#080808" strokeWidth="2" />
				<path
					d="M104 424C124 366 146 352 142 388C138 424 122 438 134 420C152 392 164 388 164 408C166 428 182 398 190 402C198 408 188 426 202 418C222 404 226 372 218 392C210 420 230 428 262 400"
					fill="none"
					stroke="#080808"
					strokeWidth="4"
					strokeLinecap="round"
				/>
				<g fill="none" stroke="#080808" strokeWidth="2">
					<circle cx="366" cy="404" r="52" fill="#080808" />
					{SEAL_NOTCHES.map(angle => (
						<path key={angle} d="M366 404m0-54v-9" transform={`rotate(${angle} 366 404)`} />
					))}
				</g>
				<circle cx="366" cy="404" r="42" fill="none" stroke="#fff" strokeWidth="1.5" />
				<path d="M345 405L360 420L389 388" fill="none" stroke="#fff" strokeWidth="7" />
			</svg>
			<ol>
				<li>Check identity</li>
				<li>Sign</li>
				<li>Notarize</li>
				<li>Verify years later</li>
			</ol>
		</div>
	)
}

const invoices = [
	{ name: "Invoice 1", amount: "₱1,120" },
	{ name: "Invoice 2", amount: "₱560" },
	{ name: "Invoice 3", amount: "₱2,240" },
]

function InvoicePhone({ isOnline }: { isOnline: boolean }) {
	return (
		<svg
			viewBox="0 0 260 440"
			aria-hidden="true"
			fontFamily="Geist,Arial,sans-serif"
			fill="#080808"
		>
			<rect
				x="4"
				y="4"
				width="252"
				height="432"
				rx="38"
				fill="#080808"
				stroke="#fff"
				strokeWidth="2"
			/>
			<rect x="15" y="15" width="230" height="410" rx="28" fill="#f4f4f4" />
			<text x="30" y="92" fontSize="27" fontWeight="600" letterSpacing="-.8">
				Invoices
			</text>
			<path
				d="M196 45a14 14 0 0 1 20 0M201 51a7 7 0 0 1 10 0"
				fill="none"
				stroke="#080808"
				strokeWidth="3"
				strokeLinecap="round"
			/>
			<circle cx="206" cy="57" r="2.5" />
			{!isOnline && (
				<>
					<path d="M195 60L217 38" stroke="#f4f4f4" strokeWidth="7" />
					<path d="M195 60L217 38" stroke="#080808" strokeWidth="3" strokeLinecap="round" />
				</>
			)}
			{invoices.map(({ name, amount }, index) => {
				const top = 118 + index * 78
				return (
					<Fragment key={name}>
						<rect x="30" y={top} width="200" height="66" rx="12" fill="#fff" stroke="#c4c4c4" />
						{isOnline ? (
							<>
								<circle cx="54" cy={top + 31} r="11" fill="#080808" />
								<path
									d={`M48.5 ${top + 31}l4 4.5l7-8`}
									fill="none"
									stroke="#fff"
									strokeWidth="2.5"
								/>
							</>
						) : (
							<circle
								cx="54"
								cy={top + 31}
								r="10"
								fill="none"
								stroke="#080808"
								strokeWidth="2"
								strokeDasharray="4 3.85"
							/>
						)}
						<text x="76" y={top + 28} fontSize="15" fontWeight="600">
							{name}
						</text>
						<text x="76" y={top + 48} fontSize="13" fill="#555">
							{isOnline ? "Synced" : "Draft"}
						</text>
						<text x="218" y={top + 38} fontSize="15" fontWeight="600" textAnchor="end">
							{amount}
						</text>
					</Fragment>
				)
			})}
			<rect x="30" y="364" width="200" height="42" rx="21" />
			<text x="130" y="390" fontSize="15" fontWeight="600" fill="#fff" textAnchor="middle">
				{isOnline ? "All synced" : "New draft"}
			</text>
		</svg>
	)
}

export function InvoicingDrawing() {
	return (
		<div
			className="pic inv"
			role="img"
			aria-label="Drawing of two phones. Offline, three invoice drafts are saved on the phone. Back online, all three are synced."
		>
			<figure>
				<InvoicePhone isOnline={false} />
				<figcaption>Offline: drafts stay on the phone</figcaption>
			</figure>
			<i />
			<figure>
				<InvoicePhone isOnline />
				<figcaption>Back online: they sync</figcaption>
			</figure>
		</div>
	)
}

function DayBars({ days }: { days: number }) {
	return (
		<u>
			{Array.from({ length: days }, (_, index) => (
				<i key={index} />
			))}
		</u>
	)
}

export function ProcurementDrawing() {
	return (
		<div
			className="pic days"
			role="img"
			aria-label="Chart. The buying cycle went from about 30 days to about 7 days."
		>
			<div>
				<span>Before, about</span>
				<b>30 days</b>
				<DayBars days={30} />
			</div>
			<div>
				<span>After, about</span>
				<b>7 days</b>
				<DayBars days={7} />
			</div>
		</div>
	)
}
