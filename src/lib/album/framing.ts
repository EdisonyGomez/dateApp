/**
 * Encuadre del álbum según el espacio disponible. Mide el escenario y no la
 * pantalla: sirve igual en un celular acostado, un plegable o un monitor.
 */

import { isLeftPage } from "./navigation"

export interface Viewport {
  width: number
  height: number
}

/** medidas del álbum en unidades de la escena */
export const PAGE = { width: 1.5, height: 2 }
export const COVER = { width: 1.64, height: 2.2 }

export const FIELD_OF_VIEW = 28
const TAN = Math.tan((FIELD_OF_VIEW * Math.PI) / 360)

/** lo que debe caber, con aire para el encaje, la inclinación y la sombra */
const CLOSED_FIT = { width: 2.15, height: 2.66 }
const SINGLE_FIT = { width: 1.84, height: 2.62 }
const SPREAD_FIT = { width: 3.62, height: 2.62 }

/** Se muestran dos páginas mientras no encojan las fotos por debajo de esta proporción. */
const SPREAD_MIN_SCALE = 0.7

const scaleFor = ({ width, height }: Viewport, fit: { width: number; height: number }) =>
  Math.min(width / fit.width, height / fit.height)

export const showsSpread = (viewport: Viewport): boolean =>
  scaleFor(viewport, SPREAD_FIT) >= scaleFor(viewport, SINGLE_FIT) * SPREAD_MIN_SCALE

/** Lo que ocupan los controles con su aire, en píxeles. */
const ARROW_ROOM = 68
const BUTTONS_ROOM = 178

export type Room = "nothing" | "arrows" | "everything"

/** Qué controles caben a cada lado del álbum abierto sin taparlo. */
export function roomBeside(viewport: Viewport): Room {
  const [fit, pages] = showsSpread(viewport) ? [SPREAD_FIT, 2] : [SINGLE_FIT, 1]
  const margin = (viewport.width - scaleFor(viewport, fit) * COVER.width * pages) / 2
  if (margin >= BUTTONS_ROOM) return "everything"
  return margin >= ARROW_ROOM ? "arrows" : "nothing"
}

/** Trozo de escena que se ve a esa distancia. */
export const visibleArea = ({ width, height }: Viewport, distance: number) => ({
  height: 2 * distance * TAN,
  width: (2 * distance * TAN * width) / height,
})

const mix = (from: number, to: number, amount: number) => from + (to - from) * amount

/** Dónde poner la cámara. `opened` va de 0 (cerrado) a 1 (abierto). */
export function frameBook(viewport: Viewport, { opened, page }: { opened: number; page: number }) {
  const spread = showsSpread(viewport)
  const open = spread ? SPREAD_FIT : SINGLE_FIT
  const width = mix(CLOSED_FIT.width, open.width, opened)
  const height = mix(CLOSED_FIT.height, open.height, opened)
  const openX = spread ? 0 : ((isLeftPage(page) ? -1 : 1) * PAGE.width) / 2
  return {
    distance: Math.max(height, (width * viewport.height) / viewport.width) / (2 * TAN),
    x: mix(COVER.width / 2, openX, opened),
  }
}
