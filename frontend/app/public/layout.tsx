import type React from "react"
import type { Metadata } from "next"

// Les liens publics sont des liens « secrets » : on évite leur indexation.
export const metadata: Metadata = {
  title: "Note partagée — Notes App",
  robots: { index: false, follow: false },
}

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return children
}
