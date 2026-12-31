const RESULTS = [
	{ width: 148, from: 2 },
	{ width: 118, from: 0 },
	{ width: 92, from: 3 },
	{ width: 64, from: 1 },
]

export function RagFactoryDrawing() {
	return (
		<>
			<svg
				className="wide"
				viewBox="0 0 1360 372"
				role="img"
				aria-label="How RAG Factory works. A question goes to a search by meaning and a search by exact words. The results are combined and reranked, then the AI writes an answer with its source."
			>
				<g fill="none" stroke="#5a5a5a" strokeWidth="1.5">
					<path d="M290 186C350 186 340 76 400 76" />
					<path d="M290 186C350 186 340 296 400 296" />
					<path d="M670 76C730 76 720 186 780 186" />
					<path d="M670 296C730 296 720 186 780 186" />
					<path d="M980 186H1040" />
				</g>
				<g className="trace" fill="none" stroke="#ffa84f" strokeWidth="2.5">
					<path data-wire="split" pathLength="1" d="M290 186C350 186 340 76 400 76" />
					<path data-wire="split" pathLength="1" d="M290 186C350 186 340 296 400 296" />
					<path data-wire="merge" pathLength="1" d="M670 76C730 76 720 186 780 186" />
					<path data-wire="merge" pathLength="1" d="M670 296C730 296 720 186 780 186" />
					<path data-wire="answer" pathLength="1" d="M980 186H1040" />
				</g>
				<g fill="#fff" fontSize="25" fontWeight="500" letterSpacing="-.5">
					<g data-node="question">
						<rect x="1" y="126" width="289" height="120" fill="#0a0a0a" stroke="#fff" />
						<text x="28" y="178">
							What documents
						</text>
						<text x="28" y="210">
							do I need?
						</text>
					</g>
					<g data-node="search">
						<rect x="400" y="26" width="270" height="100" fill="#0a0a0a" stroke="#fff" />
						<text x="428" y="84">
							Search by meaning
						</text>
					</g>
					<g data-node="search">
						<rect x="400" y="246" width="270" height="100" fill="#0a0a0a" stroke="#fff" />
						<text x="428" y="304">
							Search by words
						</text>
					</g>
					<g data-node="rank">
						<rect x="780" y="86" width="200" height="200" fill="#0a0a0a" stroke="#fff" />
						{RESULTS.map(({ width, from }, index) => (
							<rect
								key={width}
								data-rank={(from - index) * 38}
								x="806"
								y={114 + index * 38}
								width={width}
								height="24"
								fill={index === 0 ? "#5fd07a" : "#5a6a8c"}
							/>
						))}
					</g>
					<g data-node="answer" fill="#0a0a0a">
						<rect x="1040" y="86" width="319" height="200" fill="#ffa84f" />
						<text x="1068" y="144">
							A valid ID and
						</text>
						<text x="1068" y="176">
							proof of address.
						</text>
						<text x="1068" y="246" fontSize="19" letterSpacing="0">
							[1] From your document
						</text>
					</g>
				</g>
				<g fill="#c4c4c4" fontSize="19">
					<text x="1" y="280">
						A question comes in
					</text>
					<text x="780" y="320">
						Combine and rerank
					</text>
					<text x="1040" y="320">
						Answer, with its source
					</text>
				</g>
			</svg>
			<div
				className="flow"
				role="img"
				aria-label="Diagram. A question goes to a search by meaning and a search by exact words, the results are combined and reranked, then the answer is written."
			>
				<p data-step>What documents do I need?</p>
				<i />
				<div className="two">
					<p data-step>Search by meaning</p>
					<p data-step>Search by words</p>
				</div>
				<i />
				<p data-step>Combine and rerank</p>
				<i />
				<p className="a" data-step>
					A valid ID and proof of address. <span>[1] From your document</span>
				</p>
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
					data-signature
					pathLength="1"
					d="M104 424C124 366 146 352 142 388C138 424 122 438 134 420C152 392 164 388 164 408C166 428 182 398 190 402C198 408 188 426 202 418C222 404 226 372 218 392C210 420 230 428 262 400"
					fill="none"
					stroke="#2456c8"
					strokeWidth="4"
					strokeLinecap="round"
				/>
				<g data-seal>
					<g fill="none" stroke="#b3261e" strokeWidth="2">
						<circle cx="366" cy="404" r="52" fill="#c8342b" />
						{SEAL_NOTCHES.map(angle => (
							<path key={angle} d="M366 404m0-54v-9" transform={`rotate(${angle} 366 404)`} />
						))}
					</g>
					<circle cx="366" cy="404" r="42" fill="none" stroke="#fff" strokeWidth="1.5" />
					<path d="M345 405L360 420L389 388" fill="none" stroke="#fff" strokeWidth="7" />
				</g>
			</svg>
			<ol>
				<li data-step>Check identity</li>
				<li data-step>Sign</li>
				<li data-step>Notarize</li>
				<li data-step>Verify years later</li>
			</ol>
		</div>
	)
}

const invoices = [
	{ name: "Invoice 1", amount: "₱1,120" },
	{ name: "Invoice 2", amount: "₱560" },
	{ name: "Invoice 3", amount: "₱2,240" },
]

function InvoiceState({ top, isSynced }: { top: number; isSynced: boolean }) {
	return (
		<>
			{isSynced ? (
				<>
					<circle cx="54" cy={top + 31} r="11" fill="#1f9d55" />
					<path d={`M48.5 ${top + 31}l4 4.5l7-8`} fill="none" stroke="#fff" strokeWidth="2.5" />
				</>
			) : (
				<circle
					cx="54"
					cy={top + 31}
					r="10"
					fill="none"
					stroke="#d9822b"
					strokeWidth="2"
					strokeDasharray="4 3.85"
				/>
			)}
			<text x="76" y={top + 48} fontSize="13" fill="#555">
				{isSynced ? "Synced" : "Draft"}
			</text>
		</>
	)
}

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
				stroke="#080808"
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
					<g key={name} data-invoice={isOnline ? "" : undefined}>
						<rect x="30" y={top} width="200" height="66" rx="12" fill="#fff" stroke="#c4c4c4" />
						{isOnline ? (
							<>
								<g data-draft opacity="0">
									<InvoiceState top={top} isSynced={false} />
								</g>
								<g data-synced>
									<InvoiceState top={top} isSynced />
								</g>
							</>
						) : (
							<InvoiceState top={top} isSynced={false} />
						)}
						<text x="76" y={top + 28} fontSize="15" fontWeight="600">
							{name}
						</text>
						<text x="218" y={top + 38} fontSize="15" fontWeight="600" textAnchor="end">
							{amount}
						</text>
					</g>
				)
			})}
			<rect
				x="30"
				y="364"
				width="200"
				height="42"
				rx="21"
				fill={isOnline ? "#1f9d55" : "#2f6fe0"}
			/>
			<g fontSize="15" fontWeight="600" fill="#fff" textAnchor="middle">
				{isOnline ? (
					<>
						<text data-draft opacity="0" x="130" y="390">
							Syncing
						</text>
						<text data-synced x="130" y="390">
							All synced
						</text>
					</>
				) : (
					<text x="130" y="390">
						New draft
					</text>
				)}
			</g>
		</svg>
	)
}

export function InvoicingDrawing() {
	return (
		<div
			className="phones"
			role="img"
			aria-label="Drawing of two phones. Offline, three invoice drafts are saved on the phone. Back online, all three are synced."
		>
			<figure>
				<InvoicePhone isOnline={false} />
				<figcaption>Offline: drafts stay on the phone</figcaption>
			</figure>
			<div className="signal">
				{invoices.map(({ name }) => (
					<i key={name} data-packet />
				))}
			</div>
			<figure>
				<InvoicePhone isOnline />
				<figcaption>Back online: they sync</figcaption>
			</figure>
		</div>
	)
}

const DAYS = Array.from({ length: 30 }, (_, index) => index + 1)

export function ProcurementDrawing() {
	return (
		<div
			className="days"
			role="img"
			aria-label="Chart. The procurement cycle went from about 30 days to about 7 days."
		>
			<p>
				<b data-count>7</b>
				<span>
					days or so
					<em data-was>down from about 30</em>
				</span>
			</p>
			<div className="bars">
				{DAYS.map(day => (
					<i key={day} data-day={day} data-spent={day > 7 ? "" : undefined} />
				))}
			</div>
		</div>
	)
}
