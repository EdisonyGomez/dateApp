/** Expresiones: qué hacen los ojos, las cejas y la boca en cada cara. */

import type { FaceName } from "./moves"

export type EyesKind = "open" | "closed" | "happy" | "wink" | "star" | "heart"
export type MouthKind = "smile" | "open" | "grin" | "side" | "flat" | "sad" | "wavy" | "kiss" | "o" | "O" | "tongue"

export interface Expression {
  mouth: MouthKind
  eyes?: EyesKind
  /** cuánto se abre el ojo; 1 = normal */
  lid?: number
  /** altura de las cejas */
  brow?: number
  /** cejas hacia adentro y arriba (+, pena) o hacia abajo (−, rabia) */
  tilt?: number
  /** una ceja más alta que la otra */
  uneven?: number
  /** 1 = rubor normal */
  blush?: number
  tear?: boolean
  sweat?: boolean
}

export const EXPRESSIONS: Record<FaceName, Expression> = {
  sereno: { mouth: "smile" },
  feliz: { mouth: "open", brow: 0.02 },
  radiante: { eyes: "happy", mouth: "open", brow: 0.04, blush: 1.4 },
  triste: { mouth: "sad", brow: 0.01, tilt: 0.28, lid: 0.86, tear: true },
  emocionado: { eyes: "star", mouth: "open", brow: 0.06, blush: 1.4 },
  tranquilo: { eyes: "closed", mouth: "smile", brow: 0.01 },
  estresado: { mouth: "wavy", tilt: 0.2, brow: -0.02, sweat: true },
  agradecido: { eyes: "closed", mouth: "smile", brow: 0.03, blush: 1.7 },
  neutral: { mouth: "flat" },
  cansado: { lid: 0.45, mouth: "flat", tilt: 0.12 },
  dormido: { eyes: "closed", mouth: "o", brow: 0.01 },
  sorpresa: { lid: 1.14, mouth: "O", brow: 0.08 },
  confundido: { mouth: "wavy", brow: 0.02, uneven: 0.06 },
  enojado: { mouth: "sad", tilt: -0.34, brow: -0.045, lid: 0.8, blush: 1.5 },
  asustado: { lid: 1.12, mouth: "wavy", tilt: 0.3, brow: 0.05, sweat: true, blush: 0 },
  enamorado: { eyes: "heart", mouth: "open", brow: 0.04, blush: 1.9 },
  beso: { eyes: "closed", mouth: "kiss", brow: 0.03, blush: 1.8 },
  apenado: { mouth: "smile", tilt: 0.16, brow: 0.03, blush: 2.2, lid: 0.9 },
  concentrado: { mouth: "tongue", tilt: -0.08, brow: -0.01, lid: 0.86 },
  pensativo: { mouth: "side", uneven: 0.07, brow: 0.02 },
  orgulloso: { eyes: "closed", mouth: "grin", brow: 0.05 },
  enfermo: { lid: 0.5, mouth: "wavy", tilt: 0.2, blush: 2.2 },
  guino: { eyes: "wink", mouth: "open", brow: 0.03 },
}

/** ¿El ojo 3D de ese lado se esconde y se dibuja cerrado? `side`: -1 izquierda, 1 derecha */
export const isShut = ({ eyes }: Expression, side: number): boolean =>
  eyes === "closed" || eyes === "happy" || (eyes === "wink" && side > 0)
