/**
 * De "cómo se ve" a "qué piezas lleva": con qué forma, de qué color y dónde va cada una.
 * Son solo datos; quien los convierte en mallas es avatar.ts.
 */

import { COLORS, EYE_COLORS, HAIR_COLORS, SKINS, isDress, isPajama, isPlain, type Look } from "../look"
import type { PropName } from "./moves"
import { onFront, type Point, type Solid } from "./sdf"
import { COVERING_HATS, EYE, HATS_WITH_TRIM, skull, type HairStyle, type HatKind, type PajamaKind, type Part } from "./shapes"

/** Medidas del muñeco, desde el piso. */
export const BONES = {
  hip: 0.42,
  neck: 0.86,
  head: 1.385,
  shoulderX: 0.185,
  shoulderY: 0.765,
  upperArm: 0.17,
  foreArm: 0.155,
  thigh: 0.17,
  shin: 0.17,
}

/* ───────── piezas ───────── */

export interface Line {
  width: number
  /** lo acerca a la cámara lo justo para que se vea sobre la piel que toca */
  pull?: number
  /** qué rodea la pieza: distingue su cara de adentro, que roza la piel */
  around?: "head" | "body"
}

export const DEFAULT_LINE = 0.022

export interface Piece {
  part: Part
  paint: Paint
  /** contorno de tinta; 0 = sin contorno */
  line?: number | Line
  position?: Point
  rotation?: Point
  scale?: number
}

/** pelo y capuchas: el contorno se tiene que ver sobre la frente */
const OVER_HEAD: Line = { width: DEFAULT_LINE, pull: 0.056, around: "head" }

/** Punto a `lift` de la cabeza, en el ángulo `a` y la altura `y`. */
function around(H: Solid, a: number, y: number, lift: number): Point {
  let [inside, outside] = [0, 1.6]
  for (let i = 0; i < 22; i++) {
    const middle = (inside + outside) / 2
    if (H(Math.sin(a) * middle, y, Math.cos(a) * middle) < lift) inside = middle
    else outside = middle
  }
  return [Math.sin(a) * inside, y, Math.cos(a) * inside]
}

const SHORT_HAIR: Look["hair"][] = ["calvo", "rapado", "tupe"]

/** Origen: centro de la cabeza. */
export function headPieces(look: Look): Piece[] {
  const { shape, hair, hat, outfit } = look
  const pajama = isPajama(outfit)
  const pieces: Piece[] = [{ part: ["head", shape, !pajama && SHORT_HAIR.includes(hair)], paint: "skin" }]

  if (pajama) {
    const kind = outfit as PajamaKind
    const snout = kind === "cerdo"
    pieces.push(
      { part: ["hood", kind, shape], paint: "top", line: OVER_HEAD },
      { part: ["hoodTrim", kind], paint: snout ? "accent" : "light", line: snout ? 0.014 : 0 },
    )
    if (hair !== "calvo")
      pieces.push({ part: ["fringe", shape], paint: "hair", line: { width: 0.018, pull: 0.03, around: "head" } })
    return [...pieces, ...glassesPieces(look)]
  }

  if (hair !== "calvo") {
    const covered = COVERING_HATS.includes(hat)
    // bajo un gorro, un contorno tan adelantado atravesaría la tela
    pieces.push({
      part: ["hair", hair as HairStyle, shape, covered],
      paint: "hair",
      line: covered ? { ...OVER_HEAD, pull: 0.02 } : OVER_HEAD,
    })
  }
  if (hat === "flores") pieces.push(...flowerCrown(skull(shape)))
  else if (hat === "lazo") {
    pieces.push({
      part: ["hat", hat, shape],
      paint: "hat",
      position: around(skull(shape), 0.95, 0.4, 0.11),
      rotation: [-0.1, 0.55, -0.5],
      scale: 1.05,
    })
  } else if (hat !== "nada") {
    pieces.push({ part: ["hat", hat as HatKind, shape], paint: "hat" })
    if (HATS_WITH_TRIM.includes(hat)) pieces.push({ part: ["hatTrim", hat as HatKind, shape], paint: "hatTrim" })
  }
  return [...pieces, ...glassesPieces(look)]
}

const FLOWERS = 11
function flowerCrown(H: Solid): Piece[] {
  return Array.from({ length: FLOWERS }).flatMap((_, i): Piece[] => {
    const a = (i / FLOWERS) * Math.PI * 2
    const scale = i % 2 ? 0.9 : 1.2
    const rotation: Point = [-0.35 * Math.cos(a), a, 0.35 * Math.sin(a) + i]
    const spot = (lift: number) => around(H, a, 0.3 - 0.06 * Math.cos(a), lift)
    return [
      { part: ["flower"], paint: PETALS[i % PETALS.length], line: 0.012, position: spot(0.13), rotation, scale },
      { part: ["dot"], paint: "star", line: 0.008, position: spot(0.13 + 0.035 * scale), rotation, scale },
    ]
  })
}

function glassesPieces({ glasses, shape }: Look): Piece[] {
  if (glasses === "nada") return []
  const eye = onFront(skull(shape), EYE.x, EYE.y).point
  return [{ part: ["glasses", glasses], paint: "glasses", line: 0.01, position: [0, EYE.y, eye[2] + 0.1] }]
}

/** Origen: el piso. */
export function bodyPieces({ outfit, neck }: Look): Piece[] {
  const pieces: Piece[] = [{ part: ["garment", outfit], paint: "top" }]
  const trim: Paint = isPajama(outfit) ? "light" : outfit === "overol" ? "bottom" : "accent"
  pieces.push({ part: ["garmentTrim", outfit], paint: trim, line: { width: 0.013, pull: 0.025, around: "body" } })
  if (outfit === "overol") pieces.push({ part: ["garmentButtons"], paint: "accent", line: 0.008 })
  if (isPajama(outfit))
    pieces.push({ part: ["tail", outfit as PajamaKind], paint: outfit === "conejo" ? "light" : "plain", line: 0.016 })
  if (outfit === "vestido") {
    for (const side of [-1, 1]) pieces.push({ part: ["puff"], paint: "top", line: 0.019, position: [side * 0.205, 0.765, 0] })
  }
  if (!isPajama(outfit) && !isDress(outfit) && outfit !== "overol") pieces.push({ part: ["pants"], paint: "bottom" })
  if (neck === "bufanda") pieces.push({ part: ["neckwear", neck], paint: "accent", line: 0.018 })
  if (neck === "collar") pieces.push({ part: ["neckwear", neck], paint: "star", line: 0.008 })
  return pieces
}

/** Origen: la cintura. */
export const skirtPieces = ({ outfit }: Look): Piece[] =>
  outfit === "vestido" || outfit === "qipao" ? [{ part: ["skirt", outfit], paint: "skirt" }] : []

/* ───────── brazos y piernas ───────── */

/** iguales en todos los avatares: solo cambia su color */
export const LIMBS = {
  upperArm: ["limb", 0.066, BONES.upperArm],
  foreArm: ["limb", 0.06, BONES.foreArm],
  sleeveCuff: ["cuff", 0.072],
  hand: ["hand"],
  thigh: ["limb", 0.09, BONES.thigh],
  shin: ["limb", 0.078, BONES.shin - 0.03],
  ankleCuff: ["cuff", 0.09],
  shoe: ["shoe"],
  sole: ["sole"],
} satisfies Record<string, Part>

export interface LimbPaints {
  upperArm: Paint
  foreArm: Paint
  /** sin puño si la manga es corta */
  sleeveCuff: Paint | null
  leg: Paint
  ankle: Paint
  hasSole: boolean
}
export function limbPaints({ outfit }: Look): LimbPaints {
  const pajama = isPajama(outfit)
  const dress = isDress(outfit)
  const longSleeve = pajama || outfit === "buzo" || outfit === "cuello"
  return {
    upperArm: outfit === "vestido" ? "skin" : "plain",
    foreArm: longSleeve ? "plain" : "skin",
    sleeveCuff: !longSleeve ? null : outfit === "buzo" ? "accent" : "plain",
    leg: pajama ? "plain" : dress ? "skin" : "bottom",
    ankle: pajama ? "plain" : dress ? "light" : "bottom",
    hasSole: !pajama,
  }
}

/* ───────── colores ───────── */

const PETALS = ["petalPink", "petalCream", "petalYellow", "petalLilac"] as const
export type Paint =
  | "skin"
  | "hair"
  | "top"
  | "plain"
  | "skirt"
  | "bottom"
  | "shoes"
  | "sole"
  | "accent"
  | "light"
  | "hat"
  | "hatTrim"
  | "glasses"
  | "star"
  | (typeof PETALS)[number]

/** los números los entiende el sombreador (toon.ts) */
export const PATTERNS = { liso: 0, rayas: 1, lunares: 2, corazon: 3, vueltiao: 4 } as const

export interface Coat {
  color: string
  /** si falta, se deriva del color */
  shade?: string
  pattern?: (typeof PATTERNS)[keyof typeof PATTERNS]
  patternColor?: string
  /** aro de brillo del pelo */
  shine?: boolean
}

const MATTE_HAIR: Look["hair"][] = ["despeinado", "rizos", "afro", "rizado", "rapado"]
const VUELTIAO = { straw: "#f7e6c0", dye: "#3b2a33" }

export function coatsFor(look: Look): Record<Paint, Coat> {
  const [top, bottom, shoes, accent] = [COLORS[look.top], COLORS[look.bottom], COLORS[look.shoes], COLORS[look.accent]]
  const pattern = isPlain(look.outfit) ? PATTERNS.liso : PATTERNS[look.print]
  const straw = look.hat === "vueltiao"
  return {
    skin: { color: SKINS[look.skin][0], shade: SKINS[look.skin][1] },
    hair: { color: HAIR_COLORS[look.hairColor], shine: !MATTE_HAIR.includes(look.hair) },
    top: { color: top, pattern, patternColor: accent },
    plain: { color: top },
    // el corazón va solo en el pecho
    skirt: { color: top, pattern: pattern === PATTERNS.corazon ? PATTERNS.liso : pattern, patternColor: accent },
    bottom: { color: bottom },
    shoes: { color: isPajama(look.outfit) ? top : shoes },
    sole: { color: COLORS.leche },
    accent: { color: accent },
    light: { color: COLORS.leche },
    hat: straw ? { color: VUELTIAO.straw, pattern: PATTERNS.vueltiao, patternColor: VUELTIAO.dye } : { color: accent },
    hatTrim: { color: straw ? VUELTIAO.dye : COLORS.leche },
    // unas gafas color leche se perderían en la piel
    glasses: { color: look.accent === "leche" ? "#5e3350" : accent },
    star: { color: "#ffce4a" },
    petalPink: { color: "#ffb3c7" },
    petalCream: { color: "#fff6ee" },
    petalYellow: { color: "#ffe08f" },
    petalLilac: { color: "#d5c8f6" },
  }
}
export const irisColor = (look: Look): string => EYE_COLORS[look.eyeColor]

/* ───────── cosas en la mano ───────── */

export interface HandheldPiece {
  part: Part
  color: string
  line: number
}
export const HANDHELDS: Record<PropName, { pieces: HandheldPiece[]; scale?: number }> = {
  lupa: {
    pieces: [
      { part: ["handheld", "magnifierFrame"], color: "#dc3f69", line: 0.014 },
      { part: ["handheld", "magnifierGlass"], color: "#d8f0ff", line: 0 },
    ],
  },
  lapiz: {
    pieces: [
      { part: ["handheld", "pencilBody"], color: "#ffd15c", line: 0.014 },
      { part: ["handheld", "pencilTip"], color: "#ffe6c7", line: 0.014 },
      { part: ["handheld", "pencilEraser"], color: "#ff8fae", line: 0.014 },
    ],
  },
  carta: {
    pieces: [
      { part: ["handheld", "envelope"], color: "#fffaf4", line: 0.014 },
      { part: ["handheld", "envelopeSeal"], color: "#e2476f", line: 0 },
    ],
  },
  libro: {
    pieces: [
      { part: ["handheld", "bookCover"], color: "#e2476f", line: 0.014 },
      { part: ["handheld", "bookPages"], color: "#fffaf0", line: 0.01 },
    ],
  },
  taza: {
    pieces: [
      { part: ["handheld", "mug"], color: "#ff9dba", line: 0.014 },
      { part: ["handheld", "mugDrink"], color: "#6b4434", line: 0 },
    ],
  },
  regalo: {
    pieces: [
      { part: ["handheld", "giftBox"], color: "#ffb3cb", line: 0.014 },
      { part: ["handheld", "giftRibbon"], color: "#dc3f69", line: 0.014 },
    ],
  },
  corazon: { pieces: [{ part: ["heart"], color: "#ff5c86", line: 0.06 }], scale: 0.24 },
}

/* ───────── qué hay que esculpir ───────── */

export const BODY_PARTS: Part[] = Object.values(LIMBS)
/** objetos y ojos especiales: se esculpen mientras los avatares ya se ven */
export const EXTRA_PARTS: Part[] = [
  ["heart"],
  ["star"],
  ...Object.values(HANDHELDS).flatMap(({ pieces }) => pieces.map(({ part }) => part)),
]
export const ALWAYS_NEEDED: Part[] = [...BODY_PARTS, ...EXTRA_PARTS]

/** Las piezas propias de este avatar, además de BODY_PARTS. */
export const partsFor = (look: Look): Part[] =>
  [...headPieces(look), ...bodyPieces(look), ...skirtPieces(look)].map(({ part }) => part)
