import { describe, expect, it } from "vitest"

import { findWords } from "./find-words"

const found = (texts: string[], query: string) =>
	findWords(texts, query).map(({ text, start, end }) => texts[text]!.slice(start, end))

describe("findWords", () => {
	it("finds the exact word in any case, and not inside another word", () => {
		expect(found(["AI for email", "Use ai. Training"], "AI")).toEqual(["AI", "ai"])
	})

	it("finds words that begin with it while the word is unfinished", () => {
		expect(found(["E-notary platform", "Notarize"], "nota")).toEqual(["nota", "Nota"])
	})

	it("prefers the whole word over longer ones", () => {
		expect(found(["Invoices", "Invoice 1"], "invoice")).toEqual(["Invoice"])
	})

	it("finds phrases across line breaks, and either kind of apostrophe", () => {
		expect(found(["Supreme\n  Court"], "supreme court")).toEqual(["Supreme\n  Court"])
		expect(found(["Let’s talk"], "let's")).toEqual(["Let’s"])
	})

	it("treats symbols as text", () => {
		expect(found(["Next.js", "Nextxjs"], "next.js")).toEqual(["Next.js"])
		expect(found(["(Except Mine)"], "(")).toEqual(["("])
		expect(found(["₱1,120"], "₱1,120")).toEqual(["₱1,120"])
	})

	it("finds nothing for an empty search", () => {
		expect(findWords(["a b"], "  ")).toEqual([])
	})
})
