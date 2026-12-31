export const LINES = {
	ny: "Hello, and Happy New Year! I'm Lux. I look after this place for Master Sean. Shall I show you around?",
	hi: "Hello, and welcome! I'm Lux. I look after this place for Master Sean. Shall I show you around?",
	again: "Yes? What would you like to know?",
	start: "This is Master Sean's room. He works at that desk, building software with his team.",
	c1: "He builds AI assistants. You ask a question, and they answer from your own documents.",
	c2: "Government offices and businesses need systems they can trust. So he builds them to keep a record of every step.",
	c3: "He leads a team, and he mentors aspiring developers on real projects.",
	c4: "When the internet drops, people still have to work. So he builds apps that keep going, and sync later.",
	work: "Here are four of the top projects he built with his team.",
	rag: "The first is RAG Factory. Government clients needed chatbots that answer from their own documents. It searches, picks the best results, and shows where the answer came from.",
	notary:
		"The second is for legal papers. It checks who you are, lets you sign online, and the signature still holds up years later.",
	invoicing:
		"The third helps businesses send invoices from a phone. If the signal is lost, the drafts wait, and then they sync.",
	procurement:
		"And the fourth is for government buying. It used to take about 30 days. Now it takes about 7.",
	suite:
		"And those are only four. He is also part of the team behind Quanby's software suite. It has 28 products, for hospitals, schools, offices and government.",
	exp: "He started with freelance work in 2021, while he was still a student. Today, he leads project teams.",
	people:
		"He also teaches. Here he is with students, with aspiring developers, and with the people who use what he builds.",
	how: "When a mistake keeps coming back, he turns it into an automatic check, so it gets caught next time.",
	do: "These are the tools he works with. The ones closest to the center are his strongest.",
	about:
		"You can bring him a problem, not just a list of tasks. He can plan it, build it, launch it, and show people how to use it.",
	who: "Master Sean is a full-stack engineer in Metro Manila, and he leads software teams. He builds AI apps and business systems, and he mentors aspiring developers.",
	built:
		"A lot more than the four projects on this page. He is part of the team behind Quanby's software suite. It has 28 products, for hospitals, schools, offices and government.",
	reach: "Email is best. Shall I take you there?",
	contact: "If you have something in mind, send Master Sean an email. Thanks for visiting.",
} as const

export type LineId = keyof typeof LINES

export const isLine = (id: string): id is LineId => id in LINES
