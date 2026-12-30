/** Files this site serves from `public/`. API calls go through the typed client instead. */
async function requestAsset(url: string, signal: AbortSignal): Promise<Response> {
	const response = await fetch(url, { signal })
	if (!response.ok) throw new Error(`${url} answered ${response.status}`)
	return response
}

export async function loadAsset(url: string, signal: AbortSignal): Promise<ArrayBuffer> {
	return (await requestAsset(url, signal)).arrayBuffer()
}

/** For a file that is stored compressed, because servers do not compress binary types. */
export async function loadGzippedAsset(url: string, signal: AbortSignal): Promise<ArrayBuffer> {
	const { body } = await requestAsset(url, signal)
	if (!body) throw new Error(`${url} has no content`)
	return new Response(body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()
}

/** A picture decoded off the main thread, scaled down to `width` when it is larger than needed. */
export async function loadBitmap(
	url: string,
	signal: AbortSignal,
	width?: number
): Promise<ImageBitmap> {
	const blob = await (await requestAsset(url, signal)).blob()
	return createImageBitmap(blob, width ? { resizeWidth: width, resizeQuality: "high" } : undefined)
}
