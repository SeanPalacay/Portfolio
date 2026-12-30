"use client"

import { useSignOutMutation } from "@/features/auth/api/session.hooks"

/** Only a signed-in person sees this. Visitors get no way into the app from here. */
export function SignedInLine({ name }: { name: string }) {
	const signOut = useSignOutMutation()

	return (
		<>
			<p className="account">Hello {name}</p>
			<p className="account">
				<button type="button" onClick={() => signOut.mutate()} disabled={signOut.isPending}>
					{signOut.isPending ? "Logging out..." : "Logout"}
				</button>
			</p>
		</>
	)
}
