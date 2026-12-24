/** Decoración automática: el álbum queda lindo aunque nadie toque nada. */

import type { Frame, Sticker } from "./types"

export interface Decoration {
  frame: Frame
  sticker: Sticker | null
}

const FRAME_CYCLE: Frame[] = ["polaroid", "ondas", "polaroid", "corazon", "estampilla"]
const STICKER_CYCLE: (Sticker | null)[] = ["estrella", "fresa", null, "mono", "corazon", "flor", null, "nube", null, "cereza", null]

/** El corazón recorta los lados: solo sirve para fotos más o menos cuadradas. */
const HEART_MAX_RATIO = 1.5

/** `index` = cuántas fotos había ya en el álbum. */
export function decorationFor(index: number, { width, height }: { width: number; height: number }): Decoration {
  const frame = FRAME_CYCLE[index % FRAME_CYCLE.length]
  const ratio = Math.max(width / height, height / width)
  return {
    // "ondas" no es vecino del corazón en el ciclo: tampoco así se repiten marcos
    frame: frame === "corazon" && ratio > HEART_MAX_RATIO ? "ondas" : frame,
    sticker: STICKER_CYCLE[index % STICKER_CYCLE.length],
  }
}
