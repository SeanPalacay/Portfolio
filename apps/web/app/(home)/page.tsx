import type { Metadata, Viewport } from "next"

import { getSession, SessionUnavailableError } from "@/services/better-auth/auth-server"
import { LandingPage } from "@/features/home/components/landing-page"
import { env } from "@/env"

const title = "PALUX, Sean Jethro Palacay"
const description = "Technical lead and full-stack engineer building AI apps and business systems."
const shareImage = {
	url: "/portfolio/palux-social.jpg",
	width: 1200,
	height: 630,
	type: "image/jpeg",
	alt: "PALUX, Sean Jethro Palacay, technical lead and full-stack engineer. His 3D studio floats above the clouds at sunset.",
}

export const metadata: Metadata = {
	metadataBase: new URL(env.NEXT_PUBLIC_APP_URL),
	title,
	description,
	openGraph: { type: "website", url: "/", title, description, images: [shareImage] },
	twitter: { card: "summary_large_image", images: [shareImage] },
	icons: {
		icon: { url: "/portfolio/icon.svg", type: "image/svg+xml" },
		apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
	},
}

export const viewport: Viewport = { themeColor: "#0a0a0a" }

export default async function Home() {
	let session: Awaited<ReturnType<typeof getSession>> = null
	try {
		session = await getSession()
	} catch (error) {
		if (!(error instanceof SessionUnavailableError)) throw error
	}

	return <LandingPage name={session?.user.name ?? null} />
}
