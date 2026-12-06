import { Instrument_Serif } from "next/font/google"

// Police d'accent pour les titres (pages d'authentification et page publique)
export const displayFont = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  display: "swap",
})
