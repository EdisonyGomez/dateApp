/**
 * Gestos: funciones puras del tiempo → postura. Todos arrancan y terminan cerca del
 * reposo y el actor suaviza el cambio, así que se pueden encadenar en cualquier orden.
 */

import type { Pose } from "./pose"
import { clamp, smooth } from "./sdf"

const { sin, cos, abs, PI, max } = Math

export type FaceName =
  | "sereno"
  | "feliz"
  | "radiante"
  | "triste"
  | "emocionado"
  | "tranquilo"
  | "estresado"
  | "agradecido"
  | "neutral"
  | "cansado"
  | "dormido"
  | "sorpresa"
  | "confundido"
  | "enojado"
  | "asustado"
  | "enamorado"
  | "beso"
  | "apenado"
  | "concentrado"
  | "pensativo"
  | "orgulloso"
  | "enfermo"
  | "guino"

export type PropName = "lupa" | "lapiz" | "carta" | "libro" | "taza" | "regalo" | "corazon"

/** hacia dónde está la pareja: -1 izquierda, 1 derecha */
export type Side = -1 | 1

export interface MoveOptions {
  /** qué tan rápido (escribir) */
  speed?: number
  /** gestos de a dos */
  side?: Side
}

export interface Move {
  /** segundos que dura; sin duración, se repite hasta que venga otro */
  duration?: number
  face?: FaceName
  prop?: PropName
  pose(t: number, options: MoveOptions): Partial<Pose>
}

/* ───────── ingredientes ───────── */

const breath = (t: number) => 0.012 * sin(t * 2.1)
/** saltitos de `height`, uno cada `each` segundos */
const hop = (t: number, each: number, height: number) => {
  const u = (t % each) / each
  return { y: 4 * height * u * (1 - u), squash: u < 0.12 || u > 0.9 ? -0.09 : 0.05 * sin(u * PI) }
}
/** las dos manos en espejo */
const both = (x: number, y: number, z: number) => ({ lx: -x, ly: y, lz: z, rx: x, ry: y, rz: z })
/** la mano que queda del lado de la pareja */
const near = (side: Side, x: number, y: number, z: number): Partial<Pose> =>
  side > 0 ? { rx: x, ry: y, rz: z } : { lx: -x, ly: y, lz: z }

const holding = { rx: 0.14, ry: 0.68, rz: 0.36, lx: -0.16, ly: 0.68, lz: 0.36 }

/* ───────── gestos ───────── */

const define = <K extends string>(moves: Record<K, Move>): Record<K, Move> => moves

const ACTIONS = define({
  quieto: { pose: (t) => ({ squash: breath(t), headZ: 0.035 * sin(t * 0.9), ly: 0.45 + breath(t), ry: 0.45 + breath(t) }) },
  saludar: {
    duration: 2,
    face: "feliz",
    pose: (t) => ({ rx: 0.58 + 0.08 * sin(t * 13), ry: 0.98, rz: 0.4, headZ: -0.13, tilt: 0.05, squash: breath(t * 2) }),
  },
  saltar: {
    duration: 1.5,
    face: "radiante",
    pose: (t) => ({ ...hop(t, 0.5, 0.26), ...both(0.55, 0.98, 0.1), hipL: 0.35, hipR: -0.2, kneeL: 0.5, kneeR: 0.5 }),
  },
  vuelta: {
    duration: 1.1,
    face: "radiante",
    pose: (t) => ({ ...hop(t, 1.1, 0.34), ...both(0.5, 0.8, 0.12), spin: smooth(0.08, 0.95, t) * PI * 2 }),
  },
  estrenar: {
    duration: 1.9,
    face: "sorpresa",
    pose: (t) => ({ headX: 0.32, lookY: -1, twist: 0.35 * sin(t * 3.4), ...both(0.34, 0.62, 0.2), squash: 0.03 * sin(t * 6) }),
  },
  bailar: {
    face: "radiante",
    pose: (t) => {
      const beat = t * 7.2
      const s = sin(beat / 2)
      return {
        y: 0.05 * abs(s),
        squash: -0.045 * cos(beat),
        roll: 0.09 * s,
        tilt: -0.16 * s,
        twist: 0.3 * s,
        headZ: 0.14 * s,
        lx: -0.45,
        ly: 0.78 + 0.24 * s,
        lz: 0.2,
        rx: 0.45,
        ry: 0.78 - 0.24 * s,
        rz: 0.2,
        hipL: max(0, s) * 0.5,
        kneeL: max(0, s) * 0.8,
        hipR: max(0, -s) * 0.5,
        kneeR: max(0, -s) * 0.8,
      }
    },
  },
  reir: {
    duration: 1.6,
    face: "radiante",
    pose: (t) => ({
      ...both(0.12, 0.62, 0.28),
      lean: 0.1,
      headX: -0.08,
      squash: 0.035 * sin(t * 26),
      y: 0.012 * abs(sin(t * 13)),
    }),
  },
  sorpresa: {
    duration: 0.8,
    face: "sorpresa",
    pose: (t) => ({ y: 0.2 * max(0, sin(t * PI * 1.5)), ...both(0.42, 0.94, 0.24), headX: -0.1, squash: 0.06 }),
  },
  buscar: {
    face: "concentrado",
    prop: "lupa",
    pose: (t) => ({
      rx: 0.33 + 0.05 * sin(t * 1.6),
      ry: 0.88,
      rz: 0.42,
      lx: -0.3,
      ly: 0.55,
      lz: 0.16,
      headY: 0.42 * sin(t * 1.6),
      headX: 0.12,
      lookX: sin(t * 1.6),
      lookY: -0.3,
      lean: 0.08,
      propZ: 0.12 * sin(t * 1.6),
    }),
  },
  escribir: {
    face: "concentrado",
    prop: "lapiz",
    pose: (t, { speed = 1 }) => ({
      rx: 0.14 + 0.07 * sin(t * 2.2 * speed),
      ry: 0.6 + 0.02 * sin(t * 15 * speed),
      rz: 0.36,
      lx: -0.2,
      ly: 0.52,
      lz: 0.3,
      headX: 0.26,
      headZ: 0.08,
      lookY: -1,
      lookX: 0.4,
      lean: 0.1,
      propX: -0.5,
      propZ: -0.45 + 0.08 * sin(t * 15 * speed),
    }),
  },
  leer: {
    face: "sereno",
    prop: "libro",
    pose: (t) => ({
      rx: 0.13,
      ry: 0.6,
      rz: 0.36,
      lx: -0.2,
      ly: 0.6,
      lz: 0.34,
      headX: 0.2,
      headY: 0.16 * sin(t * 1.3),
      lookY: -0.8,
      lookX: sin(t * 1.3),
      propX: -0.35,
    }),
  },
  entregar: {
    duration: 0.9,
    face: "feliz",
    prop: "carta",
    pose: () => ({ rx: 0.42, ry: 0.86, rz: 0.26, lx: -0.1, ly: 0.62, lz: 0.3, tilt: -0.14 }),
  },
  flotar: {
    face: "sorpresa",
    pose: (t) => ({
      ...both(0.54, 0.95, 0.08),
      hipL: 0.5 * sin(t * 8),
      hipR: -0.5 * sin(t * 8),
      kneeL: 0.5,
      kneeR: 0.5,
      roll: 0.1 * sin(t * 5),
    }),
  },
  asomarse: {
    face: "sereno",
    pose: (t) => ({ tilt: 0.2, headZ: 0.16, headY: -0.35, lookX: -1, lookY: -0.5, squash: breath(t) }),
  },
})

/** De a dos: cada quien los hace mirando hacia el otro. */
const TOGETHER = define({
  abrazo: {
    duration: 3.4,
    face: "agradecido",
    pose: (t, { side = 1 }) => ({
      ...both(0.3, 0.72, 0.36),
      lx: side < 0 ? -0.52 : 0.16,
      rx: side < 0 ? -0.16 : 0.52,
      ly: 0.66,
      headZ: -side * 0.2,
      roll: -side * (0.06 + 0.035 * sin(t * 2.4)),
      squash: 0.015 * sin(t * 2.4),
    }),
  },
  besar: {
    duration: 2,
    face: "beso",
    pose: (t, { side = 1 }) => {
      const k = smooth(0.15, 0.6, t) * smooth(2, 1.5, t)
      return {
        lean: 0.16 * k,
        roll: -side * 0.12 * k,
        y: 0.05 * k,
        headX: -0.06,
        ...both(0.2, 0.52, -0.16),
        hipL: -0.7 * k,
        kneeL: 0.9 * k,
      }
    },
  },
  besado: {
    duration: 2.6,
    face: "apenado",
    pose: (t) => ({
      ...both(0.24, 0.74, 0.34),
      headZ: 0.1 * smooth(0.5, 0.9, t),
      squash: 0.02 * sin(t * 9),
      kneeL: 0.3,
      hipL: 0.15,
    }),
  },
  chocar: {
    duration: 1.3,
    face: "radiante",
    pose: (t, { side = 1 }) => {
      const k = smooth(0.15, 0.42, t) * smooth(1.2, 0.8, t)
      return {
        ...near(side, 0.3 + 0.32 * k, 0.45 + 0.5 * k, 0.12),
        y: 0.16 * sin(clamp((t - 0.15) / 0.55) * PI),
        roll: -side * 0.08 * k,
      }
    },
  },
  manos: {
    face: "feliz",
    pose: (t, { side = 1 }) => ({ ...near(side, 0.56, 0.58 + 0.06 * sin(t * 3), 0.06), headZ: -side * 0.09, squash: breath(t) }),
  },
})

/** Así se siente cada carta. Todos se repiten: el avatar los actúa sentado sobre ella. */
const FEELINGS = define({
  feliz: {
    face: "feliz",
    pose: (t) => ({ ...hop(t, 0.62, 0.05), headZ: 0.1 * sin(t * 5), ...both(0.36, 0.6 + 0.04 * sin(t * 10), 0.16) }),
  },
  emocionado: { face: "emocionado", pose: (t) => ({ ...hop(t, 0.42, 0.13), ...both(0.42, 0.86 + 0.05 * sin(t * 15), 0.24) }) },
  enamorado: {
    face: "enamorado",
    pose: (t) => ({
      ...both(0.32, 0.86, 0.36),
      headZ: 0.16 * sin(t * 2.2),
      roll: 0.05 * sin(t * 2.2),
      squash: 0.015 * sin(t * 4.4),
    }),
  },
  agradecido: {
    face: "agradecido",
    pose: (t) => ({ ...both(0.06, 0.66, 0.3), headX: 0.14 + 0.05 * sin(t * 1.6), squash: breath(t) }),
  },
  tranquilo: {
    face: "tranquilo",
    pose: (t) => ({
      headZ: 0.09 * sin(t * 1.1),
      roll: 0.03 * sin(t * 1.1),
      squash: 0.02 * sin(t * 1.4),
      ...both(0.24, 0.5, 0.2),
    }),
  },
  neutral: { face: "neutral", pose: (t) => ({ squash: breath(t), headZ: 0.04 * sin(t * 0.8) }) },
  cansado: {
    face: "cansado",
    pose: (t) => ({
      lean: 0.12,
      headX: 0.16 + 0.05 * sin(t * 1.1),
      headZ: 0.1,
      ...both(0.27, 0.42, 0.14),
      squash: 0.02 * sin(t * 1.3) - 0.02,
    }),
  },
  triste: {
    face: "triste",
    pose: (t) => ({ headX: 0.22, headZ: 0.05 * sin(t * 0.8), lean: 0.08, ...both(0.13, 0.5, 0.26), squash: breath(t) - 0.02 }),
  },
  estresado: {
    face: "estresado",
    pose: (t) => ({ ...both(0.5, 0.98, 0.42), headZ: 0.05 * sin(t * 17), headX: 0.1, squash: 0.012 * sin(t * 13) }),
  },
  pensar: {
    face: "pensativo",
    pose: (t) => ({
      rx: 0.12,
      ry: 0.86,
      rz: 0.36,
      lx: -0.05,
      ly: 0.6,
      lz: 0.28,
      headZ: 0.14,
      headX: -0.09,
      lookX: 0.8,
      lookY: 0.8,
      squash: breath(t),
    }),
  },
  dormir: {
    face: "dormido",
    pose: (t) => ({ headX: 0.26, headZ: 0.16, squash: 0.028 * sin(t * 1.5), ...both(0.22, 0.44, 0.22) }),
  },
  aburrido: {
    face: "cansado",
    pose: (t) => ({
      rx: 0.2,
      ry: 0.82,
      rz: 0.38,
      headZ: -0.2,
      headX: 0.08,
      lookX: sin(t * 0.7),
      lookY: 0.3,
      squash: 0.02 * sin(t * 0.9) - 0.02,
    }),
  },
  asombrado: {
    face: "sorpresa",
    pose: (t) => ({ ...both(0.22, 0.88, 0.4), headX: -0.1, headZ: 0.05 * sin(t * 2), squash: 0.04 + 0.02 * sin(t * 5) }),
  },
  confundido: {
    face: "confundido",
    pose: (t) => ({
      ...both(0.5, 0.72 + 0.04 * sin(t * 1.8), 0.2),
      headZ: 0.2 * sin(t * 0.9),
      lookX: sin(t * 1.4),
      lookY: 0.5,
      squash: breath(t),
    }),
  },
  enojado: {
    face: "enojado",
    pose: (t) => ({
      ...both(0.34, 0.5, 0.02),
      lean: 0.08,
      headX: 0.12,
      headZ: 0.03 * sin(t * 9),
      squash: -0.02 + 0.014 * abs(sin(t * 6)),
      hipR: 0.18 * max(0, sin(t * 7)),
      kneeR: 0.3 * max(0, sin(t * 7)),
    }),
  },
  asustado: {
    face: "asustado",
    pose: (t) => ({ ...both(0.18, 0.8, 0.38), roll: 0.012 * sin(t * 31), headX: 0.06, lookX: sin(t * 2.6), squash: -0.03 }),
  },
  orgulloso: {
    face: "orgulloso",
    pose: (t) => ({ ...both(0.36, 0.52, -0.02), lean: -0.1, headX: -0.12, headZ: 0.06 * sin(t * 1.6), squash: 0.03 + breath(t) }),
  },
  enfermo: {
    face: "enfermo",
    pose: (t) => ({
      rx: 0.24,
      ry: 0.96,
      rz: 0.4,
      lx: -0.12,
      ly: 0.52,
      lz: 0.28,
      headX: 0.12,
      headZ: -0.16,
      roll: 0.03 * sin(t * 1.2),
      squash: -0.02 + breath(t),
    }),
  },
  coqueto: {
    face: "guino",
    pose: (t) => ({
      rx: 0.2,
      ry: 0.84,
      rz: 0.4,
      lx: -0.36,
      ly: 0.52,
      lz: -0.02,
      headZ: -0.16 + 0.05 * sin(t * 2),
      twist: 0.16 * sin(t * 2),
      roll: 0.04 * sin(t * 2),
    }),
  },
  animado: {
    face: "orgulloso",
    pose: (t) => ({
      rx: 0.4,
      ry: 0.92 + 0.1 * abs(sin(t * 4)),
      rz: 0.2,
      lx: -0.36,
      ly: 0.52,
      lz: 0.02,
      ...hop(t, 0.78, 0.05),
      headX: -0.06,
    }),
  },
  sonar: {
    face: "tranquilo",
    pose: (t) => ({
      ...both(0.09, 0.7, 0.32),
      headX: -0.14,
      headZ: 0.14 * sin(t * 0.9),
      roll: 0.04 * sin(t * 0.9),
      squash: 0.02 * sin(t * 1.4),
    }),
  },
})

export const MOVES = { ...ACTIONS, ...TOGETHER, ...FEELINGS }
export type MoveName = keyof typeof MOVES
export type Feeling = keyof typeof FEELINGS

/** Pies que cuelgan al estar sentado. */
export const swing = (t: number): Partial<Pose> => ({ kneeL: 0.32 * sin(t * 2.6), kneeR: 0.32 * sin(t * 2.6 + 2) })

/** Manos con algo entre ellas. */
export const carrying: Partial<Pose> = holding

/** Caminar: la fase la da la distancia recorrida, así los pies no patinan. */
export function gait(phase: number, run: boolean): Partial<Pose> {
  const s = sin(phase)
  const k = run ? 1.25 : 1
  const hands = 0.5 + (run ? 0.12 : 0)
  return {
    hipL: 0.62 * k * s,
    hipR: -0.62 * k * s,
    kneeL: 0.75 * k * max(0, -cos(phase)),
    kneeR: 0.75 * k * max(0, cos(phase)),
    y: 0.045 * k * abs(cos(phase)),
    roll: 0.045 * s,
    lean: run ? 0.16 : 0.04,
    headZ: 0.04 * s,
    squash: 0.02 * cos(phase * 2),
    lz: 0.05 - 0.24 * k * s,
    rz: 0.05 + 0.24 * k * s,
    ly: hands,
    ry: hands,
  }
}
