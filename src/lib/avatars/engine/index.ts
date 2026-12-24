/** Entrada del motor 3D. Se importa aparte (`import()`): trae three y pesa. */

import type { Portraits, Troupe } from "../troupe"
import { Booth } from "./booth"
import { carve } from "./carve"
import { Director } from "./director"
import { Sculptor } from "./sculptor"
import type { StageOptions } from "./stage"

export interface Theater {
  troupe: Troupe
  portraits: Portraits
  dispose(): void
}

/** lo esculpido sirve toda la sesión, aunque se cambie de pantalla */
const sculptor = new Sculptor(carve)

/** Falla si el navegador no puede con WebGL. */
export function openTheater(layer: HTMLElement, options: StageOptions): Theater {
  const troupe = new Director(layer, sculptor, options)
  let portraits: Booth
  try {
    portraits = new Booth(sculptor)
  } catch (error) {
    troupe.dispose()
    throw error
  }
  return {
    troupe,
    portraits,
    dispose() {
      troupe.dispose()
      portraits.dispose()
      sculptor.release()
    },
  }
}
