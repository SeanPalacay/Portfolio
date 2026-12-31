const plain = (text: string) => text.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/ /g, " ")

export type Found = { text: number; start: number; end: number }

export function findWords(texts: readonly string[], query: string): Found[] {
	const words = plain(query).trim()
	if (!words) return []
	const escaped = words.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+")
	const begins = `(?<![\\p{L}\\p{N}])${escaped}`
	const search = (pattern: string) =>
		texts.flatMap((content, text) =>
			Array.from(plain(content).matchAll(new RegExp(pattern, "giu")), match => ({
				text,
				start: match.index,
				end: match.index + match[0].length,
			}))
		)
	const whole = search(`${begins}(?![\\p{L}\\p{N}])`)
	return whole.length > 0 ? whole : search(begins)
}
