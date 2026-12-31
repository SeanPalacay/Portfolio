const groups: { area: string; products: [name: string, purpose: string][] }[] = [
	{
		area: "Health",
		products: [
			["Q Health", "hospital information system"],
			["QLinic", "clinic management"],
			["QLIMS", "laboratory management"],
			["Q Claims", "insurance and benefit claims"],
		],
	},
	{
		area: "Finance and operations",
		products: [
			["ProQure", "government procurement"],
			["Q ERP", "enterprise planning"],
			["Q FIMS", "financial management"],
			["QAS", "accounting"],
			["Q Inventory", "stock and supplies"],
			["QWIMS", "warehouses"],
			["QFLEET", "vehicle fleets"],
		],
	},
	{
		area: "Documents and public services",
		products: [
			["Q Legal", "online notarization"],
			["Q Sign", "digital signatures"],
			["Q Docs", "document tracking"],
			["Q Permit", "permits and licenses"],
			["Q Registry", "civil registry"],
		],
	},
	{
		area: "People and payroll",
		products: [
			["Q HRIS", "human resources"],
			["Q Payroll", "salaries and deductions"],
			["Q Logs", "attendance"],
		],
	},
	{
		area: "Education",
		products: [
			["Q Learn", "online learning"],
			["Q Speech", "speech lab"],
		],
	},
	{
		area: "Customer and digital services",
		products: [
			["Q Bot", "support chatbot"],
			["Queue", "waiting lines and tickets"],
			["Q Count", "visitor counting"],
			["Q Task", "task marketplace"],
			["Q B2B", "business marketplace"],
			["Q Web", "websites"],
			["QBYFI", "WiFi access and payments"],
		],
	},
]

export function SuiteSection() {
	return (
		<section id="suite" className="band">
			<div className="in">
				<div className="open">
					<h2>Those are only four</h2>
					<p>
						Quanby Solutions has a suite of 28 products, for hospitals, schools, offices and
						government. We are a very small team, so I have had a part in all of them: development,
						testing, supervising and management.{" "}
						<a href="https://quanbyit.com/products">See them on quanbyit.com</a>
					</p>
				</div>
				<div className="areas">
					{groups.map(({ area, products }) => (
						<div key={area}>
							<h3>{area}</h3>
							<ul>
								{products.map(([name, purpose]) => (
									<li key={name}>
										<b>{name}</b> <span>{purpose}</span>
									</li>
								))}
							</ul>
						</div>
					))}
				</div>
			</div>
		</section>
	)
}
