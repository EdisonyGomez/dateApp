import { createContext, useContext } from "react"
import { silentTroupe, type Portraits, type Troupe } from "@/lib/avatars/troupe"

export interface TheaterState {
  /** siempre se le puede pedir algo: sin 3D, simplemente no hace nada */
  troupe: Troupe
  portraits: Portraits | null
  status: "loading" | "ready" | "unavailable"
  /** les pone lo que cada quien tiene guardado */
  wearSaved(): void
}

export const TheaterContext = createContext<TheaterState>({
  troupe: silentTroupe,
  portraits: null,
  status: "loading",
  wearSaved: () => {},
})
export const useTheater = () => useContext(TheaterContext)
