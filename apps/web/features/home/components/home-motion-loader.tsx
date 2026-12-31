"use client"

import { Component, type ReactNode } from "react"
import dynamic from "next/dynamic"

const HomeMotion = dynamic(
	() =>
		import("./home-motion").then(
			module => module.HomeMotion,
			() => NoMotion
		),
	{ ssr: false }
)

function NoMotion() {
	return null
}

class MotionBoundary extends Component<{ children: ReactNode }, { hasFailed: boolean }> {
	override state = { hasFailed: false }

	static getDerivedStateFromError() {
		return { hasFailed: true }
	}

	override render() {
		return this.state.hasFailed ? null : this.props.children
	}
}

export function HomeMotionLoader() {
	return (
		<MotionBoundary>
			<HomeMotion />
		</MotionBoundary>
	)
}
