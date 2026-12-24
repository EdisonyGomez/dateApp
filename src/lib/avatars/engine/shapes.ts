/**
 * Las piezas del avatar descritas como sólidos (ver sdf.ts). Unidades: el muñeco mide
 * ~1.9 de alto. Cabeza, pelo y gorros tienen su origen en el centro de la cabeza; el
 * cuerpo y la ropa, en el piso. No depende de three: corre dentro del worker.
 */

import type { Look } from "../look"
import { ball, box, capsule, clamp, cone, egg, mix, smax, smin, smooth, torus, type Point, type Solid } from "./sdf"

const { abs, sin, cos, atan2, hypot, min, max, sign, sqrt, PI } = Math

export interface Recipe {
  solid: Solid
  min: Point
  max: Point
  /** tamaño del detalle más fino */
  cell: number
}
const recipe = (solid: Solid, min: Point, max: Point, cell = 0.04): Recipe => ({ solid, min, max, cell })

/** repite algo `n` veces alrededor de un círculo */
const sector = (angle: number, n: number, offset = 0) => {
  const step = (PI * 2) / n
  return ((((angle + offset + step / 2) % step) + step) % step) - step / 2
}

/* ───────── cabeza ───────── */

type HeadShape = Look["shape"]
/** ancho, alto, fondo, redondeo y cuánto se abre hacia la mandíbula */
const HEADS: Record<HeadShape, [number, number, number, number, number]> = {
  redonda: [0.6, 0.52, 0.52, 0.49, 0.06],
  ovalada: [0.555, 0.555, 0.51, 0.47, -0.03],
  cuadrada: [0.585, 0.53, 0.51, 0.36, 0],
}

export const skull = (shape: HeadShape): Solid => {
  const [w, h, d, r, jaw] = HEADS[shape]
  return (x, y, z) => box(x / (1 + jaw * smooth(0.15, -0.35, y)), y, z, w, h, d, r)
}

function head(shape: HeadShape, ears: boolean): Recipe {
  const H = skull(shape)
  const w = HEADS[shape][0]
  const withEars: Solid = (x, y, z) => {
    const ax = abs(x)
    const d = smin(H(x, y, z), egg(ax - w - 0.015, y + 0.07, z + 0.02, 0.075, 0.115, 0.06), 0.06)
    return smax(d, -ball(ax - w - 0.1, y + 0.07, z - 0.05, 0.05), 0.05)
  }
  return recipe(ears ? withEars : H, [-0.8, -0.65, -0.62], [0.8, 0.65, 0.62])
}

/* ───────── pelo ───────── */

interface Cap {
  /** grosor sobre la cabeza */
  t?: number
  /** altura del nacimiento adelante y en la nuca */
  front: number
  back?: number
  locks?: number
  groove?: number
  tips?: number
  from?: number
  to?: number
}

/** Casquete: la cabeza inflada `t`, recortada por una línea de nacimiento que baja hacia la nuca. */
const cap = (
  H: Solid,
  x: number,
  y: number,
  z: number,
  { t = 0.09, front, back = -0.42, locks = 7, groove = 0.016, tips = 0.05, from = -0.3, to = 0.4 }: Cap,
) => {
  const wave = abs(sin(atan2(x, z + 0.04) * locks))
  const edge = mix(back, front, smooth(from, to, z)) + tips * (1 - wave)
  return smax(H(x, y, z) - t + groove * (1 - wave), edge - y, 0.05)
}

/** Separa de la piel el borde de adelante, para que el contorno de tinta se vea sobre la frente. */
const lift = (d: number, skin: number, z: number) => smax(d, min(-0.016 - skin, z + 0.05), 0.02)

const curls = (x: number, y: number, z: number, k: number, a: number) => a * sin(k * x + 1) * sin(k * y + 2.1) * sin(k * z + 0.6)

type Bead = [x: number, y: number, z: number, r: number]
const chain = (x: number, y: number, z: number, points: Bead[], k: number) => {
  let d = 9
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b] = [points[i], points[i + 1]]
    d = smin(d, capsule(x, y, z, a[0], a[1], a[2], b[0], b[1], b[2], a[3], b[3]), k)
  }
  return d
}
const beads = (x: number, y: number, z: number, points: Bead[], k: number) => {
  let d = 9
  for (const [px, py, pz, r] of points) d = smin(d, ball(x - px, y - py, z - pz, r), k)
  return d
}

/** Melena por la espalda, con ondas opcionales. */
const mane = (x: number, y: number, z: number, length: number, wave = 0, grooves = 0.014) => {
  const s = wave * sin(y * 11)
  const width = 1 + 0.12 * smooth(0.1, -length, y)
  return (
    box((x - s * sign(x)) / width, y + length / 2 - 0.05, z + 0.3 + s * 0.5, 0.55, length / 2 + 0.15, 0.24, 0.2) +
    grooves * abs(sin(atan2(x, -z) * 9))
  )
}
/** Mechones a los lados de la cara. */
const strands = (x: number, y: number, z: number, end: number, wave = 0) =>
  egg(abs(x) - wave * sin(y * 11) - 0.52, y - (0.1 + end) / 2, z - 0.1, 0.115, (0.24 - end) / 2, 0.17) + 0.01 * abs(sin(z * 24))

const middleParting = (x: number) => 0.36 - 0.42 * smooth(0.02, 0.5, abs(x))
const sideParting = (x: number) => 0.05 + 0.24 * smooth(0.42, -0.3, x) * smooth(-0.62, -0.2, x)
const bangs = (x: number) => 0.085 + 0.05 * (x * x)

export type HairStyle = Exclude<Look["hair"], "calvo">
const HAIR: Record<HairStyle, (H: Solid) => Solid> = {
  corto: (H) => (x, y, z) => {
    let d = cap(H, x, y, z, { front: sideParting(x), back: -0.3, t: 0.095 })
    d = smin(d, egg((x - 0.1) * 0.94 + (y - 0.4) * 0.34, (y - 0.47) * 0.94 - (x - 0.1) * 0.34, z - 0.18, 0.42, 0.15, 0.34), 0.12)
    return smin(d, capsule(x, y, z, -0.05, 0.6, -0.12, -0.16, 0.74, -0.06, 0.05, 0.015), 0.07)
  },
  despeinado: (H) => (x, y, z) => {
    let d = cap(H, x, y, z, { front: 0.13 + 0.05 * sin(x * 7 + 0.8), back: -0.3, tips: 0.12, locks: 5.5, t: 0.095, groove: 0.03 })
    const a = atan2(x, z + 0.02)
    const q = hypot(x, z + 0.02)
    // dos coronas de puntas: una afuera y otra arriba
    for (const [n, offset, r0, y0, r1, y1, w] of [
      [7, 0.25, 0.42, 0.34, 0.7, 0.44, 0.13],
      [5, 0.7, 0.2, 0.5, 0.42, 0.7, 0.14],
    ]) {
      const b = sector(a, n, offset)
      d = smin(d, capsule(q * cos(b), y, q * sin(b), r0, y0, 0, r1, y1, 0, w, 0.04), 0.08)
    }
    return d
  },
  tupe: (H) => (x, y, z) => {
    const sides = smax(H(x, y, z) - 0.075, mix(-0.28, 0.24, smooth(-0.1, 0.42, z)) - y, 0.03)
    const [u, v] = [y - 0.47, z - 0.16]
    const top = egg(x, u * 0.94 - v * 0.34, v * 0.94 + u * 0.34, 0.5, 0.25, 0.5) + 0.022 * abs(sin(x * 13 + v * 2))
    return smin(sides, smax(top, 0.2 + 0.05 * abs(sin(x * 13)) - y, 0.04), 0.05)
  },
  rapado: (H) => (x, y, z) => smax(H(x, y, z) - 0.04, mix(-0.3, 0.25, smooth(-0.1, 0.44, z)) - y, 0.02),
  rizos: (H) => (x, y, z) =>
    cap(H, x, y, z, { front: 0.19, back: -0.28, t: 0.15, groove: 0, tips: 0 }) - curls(x, y, z, 15, 0.05),
  afro: (H) => (x, y, z) => {
    const cut = smax(mix(-0.32, 0.2, smooth(-0.2, 0.42, z)) - y, -0.1 - H(x, y, z), 0.02)
    return smax(egg(x, y - 0.2, z + 0.07, 0.87, 0.75, 0.72) - curls(x, y, z, 19, 0.03), cut, 0.08)
  },
  melena: (H) => (x, y, z) =>
    cap(H, x, y, z, {
      front: bangs(x),
      back: -0.47,
      from: 0.12,
      to: 0.36,
      t: 0.09 + 0.05 * smooth(0.1, -0.42, y),
      tips: 0.045,
      locks: 8,
    }),
  largo: (H) => (x, y, z) =>
    smin(
      smin(cap(H, x, y, z, { front: middleParting(x), tips: 0.02 }), mane(x, y, z, 0.98), 0.08),
      strands(x, y, z, -0.62),
      0.05,
    ),
  ondas: (H) => (x, y, z) => {
    const top = cap(H, x, y, z, { front: sideParting(-x), tips: 0.03, t: 0.09 })
    return smin(smin(top, mane(x, y, z, 0.95, 0.035), 0.08), strands(x, y, z, -0.6, 0.035), 0.06)
  },
  rizado: (H) => (x, y, z) => {
    const top = cap(H, x, y, z, { front: 0.2 - 0.1 * abs(x), t: 0.14, tips: 0, groove: 0 })
    const back = mane(x, y, z, 0.8, 0, 0) - 0.08
    return smin(smin(top, back, 0.1), strands(x, y, z, -0.45) - 0.05, 0.08) - curls(x, y, z, 14, 0.05)
  },
  coletas: (H) => (x, y, z) => {
    const tails: Bead[] = [
      [0.64, 0.24, -0.1, 0.09],
      [0.84, 0.12, -0.08, 0.17],
      [0.88, -0.16, -0.04, 0.17],
      [0.8, -0.46, 0.02, 0.03],
    ]
    return smin(cap(H, x, y, z, { front: bangs(x) + 0.03, tips: 0.045, back: -0.32 }), chain(abs(x), y, z, tails, 0.05), 0.03)
  },
  cola: (H) => (x, y, z) => {
    const tail: Bead[] = [
      [0.2, 0.52, -0.3, 0.09],
      [0.4, 0.7, -0.36, 0.17],
      [0.72, 0.56, -0.38, 0.2],
      [0.87, 0.18, -0.34, 0.17],
      [0.82, -0.2, -0.28, 0.04],
    ]
    return smin(cap(H, x, y, z, { front: 0.27, tips: 0.02, back: -0.3, locks: 9 }), chain(x, y, z, tail, 0.06), 0.03)
  },
  mono: (H) => (x, y, z) => {
    const bun = ball(x, y - 0.76, z + 0.04, 0.24) + 0.013 * abs(sin(atan2(x, z + 0.04) * 2 + y * 13))
    return smin(cap(H, x, y, z, { front: sideParting(x) + 0.05, tips: 0.02, back: -0.32, locks: 9 }), bun, 0.04)
  },
  chongos: (H) => (x, y, z) => {
    const u = abs(x) - 0.43
    const buns = ball(u, y - 0.56, z + 0.04, 0.185) + 0.012 * sin(atan2(u, z) * 3 + y * 28)
    return smin(cap(H, x, y, z, { front: bangs(x) + 0.02, tips: 0.045, back: -0.32 }), buns, 0.04)
  },
  trenzas: (H) => (x, y, z) => {
    const braid: Bead[] = [
      [0.57, -0.2, 0.12, 0.1],
      [0.59, -0.33, 0.17, 0.1],
      [0.57, -0.46, 0.22, 0.095],
      [0.54, -0.58, 0.25, 0.085],
      [0.51, -0.7, 0.27, 0.05],
    ]
    return smin(cap(H, x, y, z, { front: middleParting(x), tips: 0.02, back: -0.34 }), beads(abs(x), y, z, braid, 0.03), 0.04)
  },
}

const HATLINE = 0.17

/** `covered`: bajo un gorro el pelo se aplasta y solo asoma lo que cae por debajo de la línea. */
function hair(style: HairStyle, shape: HeadShape, covered: boolean): Recipe {
  const H = skull(shape)
  const raw = HAIR[style](H)
  const loose: Solid = style === "rapado" ? raw : (x, y, z) => lift(raw(x, y, z), H(x, y, z), z)
  const flat: Solid = (x, y, z) => smax(loose(x, y, z), min(H(x, y, z) - 0.05, y - HATLINE + 0.1 * z), 0.03)
  return recipe(covered ? flat : loose, [-1.15, -1.15, -0.95], [1.15, 1.12, 0.8], 0.036)
}

/** El flequillo que asoma bajo la capucha de las pijamas. */
function fringe(shape: HeadShape): Recipe {
  const H = skull(shape)
  const solid: Solid = (x, y, z) => {
    const front = cap(H, x, y, z, { front: 0.17 - 0.05 * sin(x * 4), t: 0.072, tips: 0.07, locks: 6 })
    return lift(smax(front, smax(0.1 - z, y - 0.47, 0.02), 0.03), H(x, y, z), z)
  }
  return recipe(solid, [-0.75, -0.1, 0], [0.75, 0.65, 0.7])
}

/* ───────── gorros ───────── */

const above = (H: Solid, x: number, y: number, z: number, t: number, line = HATLINE) =>
  smax(H(x, y, z) - t, line - y - 0.1 * z, 0.03)
const HAT_MIN: Point = [-1.15, -0.2, -1.15]
const HAT_MAX: Point = [1.15, 1.15, 1.25]

export type HatKind = Exclude<Look["hat"], "nada" | "flores">
interface Pieces {
  main: Recipe
  trim?: Recipe
}
const HATS: Record<HatKind, (H: Solid) => Pieces> = {
  lana: (H) => ({
    main: recipe((x, y, z) => above(H, x, y, z, 0.13) + 0.012 * abs(sin(atan2(x, z) * 15)), HAT_MIN, HAT_MAX),
    trim: recipe(
      (x, y, z) => {
        const fold = smax(above(H, x, y, z, 0.185) + 0.012 * abs(sin(atan2(x, z) * 15)), y + 0.1 * z - HATLINE - 0.17, 0.04)
        return smin(fold, ball(x, y - 0.76, z, 0.17) - curls(x, y, z, 26, 0.025), 0.01)
      },
      HAT_MIN,
      HAT_MAX,
    ),
  }),
  gorra: (H) => ({
    main: recipe((x, y, z) => above(H, x, y, z, 0.115), HAT_MIN, HAT_MAX),
    trim: recipe(
      (x, y, z) => {
        const visor = smax(egg(x, y - 0.27 + 0.2 * x * x + 0.16 * (z - 0.6), z - 0.56, 0.53, 0.062, 0.48), 0.35 - z, 0.02)
        return min(ball(x, y - 0.66, z, 0.055), visor)
      },
      [-0.6, -0.1, -0.2],
      [0.6, 0.8, 1.15],
      0.03,
    ),
  }),
  boina: (H) => ({
    main: recipe(
      (x, y, z) => {
        const u = x * 0.96 + (y - 0.46) * 0.28
        const v = (y - 0.46) * 0.96 - x * 0.28
        const cloth = smin(egg(u - 0.04, v, z + 0.05, 0.73, 0.2, 0.66), smax(above(H, x, y, z, 0.1), y - 0.42, 0.05), 0.06)
        return smin(cloth, capsule(u, v, z, 0.05, 0.16, -0.06, 0.08, 0.3, -0.06, 0.03, 0.025), 0.03)
      },
      HAT_MIN,
      HAT_MAX,
    ),
  }),
  vueltiao: (H) => ({
    main: recipe(
      (x, y, z) => {
        const crown = smax(above(H, x, y, z, 0.1, 0.12), y - 0.66 + 0.05 * Math.exp(-x * x * 18), 0.06)
        const brimHeight = 0.24 + 0.2 * smooth(0.6, 1.1, abs(x)) - 0.08 * smooth(0.6, 1.1, abs(z))
        return smin(crown, max(hypot(x, z) - 1.06, abs(y - brimHeight) - 0.02) - 0.018, 0.04)
      },
      HAT_MIN,
      HAT_MAX,
    ),
    trim: recipe((x, y, z) => smax(above(H, x, y, z, 0.125, 0.2), y - 0.36, 0.02), HAT_MIN, HAT_MAX),
  }),
  audifonos: (H) => ({
    main: recipe(
      (x, y, z) => smax(hypot(smax(H(x, y, 0) - 0.2, 0.14 - H(x, y, 0), 0.02) + 0.03, z) - 0.05, -0.02 - y, 0.03),
      HAT_MIN,
      HAT_MAX,
    ),
    trim: recipe((x, y, z) => box(abs(x) - 0.69, y + 0.04, z, 0.095, 0.185, 0.17, 0.09), [-0.9, -0.35, -0.3], [0.9, 0.3, 0.3]),
  }),
  lazo: () => ({
    main: recipe(
      (x, y, z) => {
        const ax = abs(x)
        const loops = egg(ax - 0.17, y - 0.03 * ax, z, 0.17, 0.05 + 0.42 * clamp(ax, 0.05, 0.3), 0.075)
        return smin(smax(loops, -ball(ax - 0.2, y, z - 0.13, 0.07), 0.03), ball(x, y, z - 0.03, 0.075), 0.02)
      },
      [-0.4, -0.3, -0.2],
      [0.4, 0.3, 0.2],
      0.022,
    ),
  }),
  gato: (H) => ({
    main: recipe(
      (x, y, z) => {
        const u = abs(x) - 0.38
        const outer = cone(u * 0.93 - (y - 0.4) * 0.3, y, z * 2.2 + 0.02, 0.46, 0.84, 0.19, 0.02) / 1.4
        const ears = smax(outer, -egg(u - 0.06, y - 0.62, z - 0.11, 0.1, 0.16, 0.07), 0.02)
        return smin(ears, smax(hypot(H(x, y, 0) - 0.09, z + 0.02) - 0.04, -y, 0.03), 0.03)
      },
      HAT_MIN,
      HAT_MAX,
    ),
  }),
}
/** gorros que aplastan el pelo */
export const COVERING_HATS: readonly Look["hat"][] = ["lana", "gorra", "vueltiao", "boina"]
/** gorros con una segunda pieza de otro color */
export const HATS_WITH_TRIM: readonly Look["hat"][] = ["lana", "gorra", "vueltiao", "audifonos"]

function flower(): Recipe {
  return recipe(
    (x, y, z) => {
      const b = sector(atan2(x, y), 5)
      const q = hypot(x, y)
      return smin(egg(q * cos(b) - 0.075, q * sin(b), z, 0.068, 0.055, 0.035), ball(x, y, z, 0.04), 0.02)
    },
    [-0.2, -0.2, -0.08],
    [0.2, 0.2, 0.08],
    0.016,
  )
}

/* ───────── pijamas de animalito ───────── */

export type PajamaKind = Extract<Look["outfit"], "oso" | "conejo" | "cerdo">
const EARS: Record<PajamaKind, Solid> = {
  oso: (x, y, z) => ball(abs(x) - 0.47, y - 0.56, z + 0.02, 0.2),
  conejo: (x, y, z) => egg(abs(x) - 0.27 - 0.1 * (y - 0.5), y - 0.93, z + 0.03, 0.14, 0.42, 0.09),
  cerdo: (x, y, z) => {
    const u = abs(x) - 0.44
    return egg(u * 0.8 + (y - 0.62) * 0.6, (y - 0.62) * 0.8 - u * 0.6, z - 0.1, 0.13, 0.22, 0.07)
  },
}
/** adentro de las orejas; en el cerdito, el hocico */
const HOOD_TRIM: Record<PajamaKind, Solid> = {
  oso: (x, y, z) => egg(abs(x) - 0.47, y - 0.57, z - 0.14, 0.11, 0.11, 0.07),
  conejo: (x, y, z) => egg(abs(x) - 0.27 - 0.1 * (y - 0.5), y - 0.95, z - 0.035, 0.075, 0.3, 0.05),
  cerdo: (x, y, z) => egg(x, y - 0.6, z - 0.5, 0.17, 0.12, 0.1),
}
const hoodBox = (kind: PajamaKind): [Point, Point] => [
  [-0.95, -0.75, -0.8],
  [0.95, kind === "conejo" ? 1.45 : 1, 0.8],
]
function hood(kind: PajamaKind, shape: HeadShape): Recipe {
  const H = skull(shape)
  const solid: Solid = (x, y, z) => {
    const cloth = smax(H(x, y, z) - 0.105, -egg(x, y + 0.08, z - 0.62, 0.545, 0.5, 0.52), 0.06)
    return lift(smin(cloth, EARS[kind](x, y, z), 0.05), H(x, y, z), z)
  }
  return recipe(solid, ...hoodBox(kind))
}
const hoodTrim = (kind: PajamaKind): Recipe => recipe(HOOD_TRIM[kind], ...hoodBox(kind), 0.026)

/* ───────── cuerpo y ropa ───────── */

const body = (x: number, y: number, z: number, add = 0) => cone(x, y, z / 0.86, 0.46, 0.76, 0.225 + add, 0.165 + add * 0.8)
const BODY_MIN: Point = [-0.62, 0.05, -0.55]
const BODY_MAX: Point = [0.62, 1.12, 0.55]
const cloth = (solid: Solid, cell?: number) => recipe(solid, BODY_MIN, BODY_MAX, cell)

const tshirt: Solid = (x, y, z) => smax(body(x, y, z, 0.032) - 0.01 * sin(atan2(x, z) * 5) * smooth(0.6, 0.4, y), 0.34 - y, 0.03)

type Outfit = Look["outfit"]
const OUTFITS: Record<Exclude<Outfit, PajamaKind>, Required<Pieces>> = {
  buzo: {
    main: cloth((x, y, z) => {
      let d = smax(body(x, y, z, 0.045) - 0.012 * sin(atan2(x, z) * 6) * smooth(0.6, 0.45, y), 0.345 - y, 0.05)
      // bolsillo de canguro, cuello y capucha caída en la espalda
      d = smin(d, box(x, y - 0.47, z - 0.215, 0.15, 0.075, 0.045, 0.035), 0.025)
      d = smin(d, torus(x, y - 0.83 - 0.16 * z, z + 0.015, 0.2, 0.068), 0.03)
      return smin(d, egg(x, y - 0.76, z + 0.25, 0.23, 0.17, 0.12), 0.06)
    }),
    trim: cloth((x, y, z) => {
      const ax = abs(x) - 0.065
      const cords = min(capsule(ax, y, z, 0, 0.8, 0.245, 0.012, 0.7, 0.265, 0.014), ball(ax - 0.012, y - 0.69, z - 0.266, 0.023))
      return min(cords, smax(smax(body(x, y, z, 0.056), 0.33 - y, 0.03), y - 0.385, 0.02))
    }, 0.015),
  },
  camiseta: {
    main: cloth(tshirt),
    trim: cloth((x, y, z) => torus(x, y - 0.855, z, 0.135, 0.035), 0.026),
  },
  cuello: {
    main: cloth((x, y, z) =>
      smin(smax(body(x, y, z, 0.04), 0.33 - y, 0.04), smax(hypot(x, z) - 0.17, abs(y - 0.86) - 0.05, 0.02), 0.03),
    ),
    trim: cloth((x, y, z) => {
      let d = smax(smax(body(x, y, z, 0.05), 0.325 - y, 0.02), y - 0.365, 0.02)
      for (const height of [0.75, 0.62, 0.49]) {
        const front = 0.245 + (0.75 - height) * 0.16
        d = min(
          d,
          capsule(x, y, z, -0.075, height, front, 0.075, height, front, 0.016),
          ball(x, y - height, z - front - 0.017, 0.028),
        )
      }
      return d
    }, 0.02),
  },
  overol: {
    main: cloth(tshirt),
    trim: cloth((x, y, z) => {
      const layer = body(x, y, z, 0.05)
      const pants = smax(layer, y - 0.53, 0.02)
      const bib = smax(smax(layer, abs(x) - 0.125, 0.02), smax(y - 0.7, -z, 0.01), 0.02)
      const straps = smax(smax(layer, abs(abs(x) - 0.115) - 0.032, 0.015), 0.5 - y, 0.01)
      return min(smin(pants, bib, 0.02), straps)
    }, 0.028),
  },
  qipao: {
    main: cloth((x, y, z) =>
      smin(smax(body(x, y, z, 0.03), 0.42 - y, 0.03), smax(hypot(x, z) - 0.16, abs(y - 0.865) - 0.05, 0.02), 0.03),
    ),
    trim: cloth((x, y, z) => {
      const seam = 0.8 - 0.13 * clamp((x + 0.02) / 0.2)
      const piping = smax(smax(body(x, y, z, 0.04), abs(y - seam) - 0.013, 0.01), smax(-0.02 - x, -z, 0.01), 0.01)
      return min(piping, torus(x, y - 0.91, z, 0.15, 0.022), ball(x - 0.05, y - 0.765, z - 0.225, 0.028))
    }, 0.018),
  },
  vestido: {
    main: cloth((x, y, z) => smax(body(x, y, z, 0.03), 0.5 - y, 0.03)),
    trim: cloth((x, y, z) => {
      const q = hypot(x, z)
      const collar = max(q - 0.245 - 0.018 * abs(sin(atan2(x, z) * 5)), abs(y - 0.84 + 0.5 * q * q) - 0.014) - 0.02
      return min(collar, torus(x, y - 0.555, z / 0.88, 0.235, 0.024))
    }, 0.015),
  },
}
const PAJAMA: Required<Pieces> = {
  main: cloth((x, y, z) =>
    smin(smax(cone(x, y, z / 0.9, 0.44, 0.76, 0.275, 0.185), 0.2 - y, 0.05), torus(x, y - 0.85, z, 0.15, 0.06), 0.04),
  ),
  trim: cloth((x, y, z) => egg(x, y - 0.5, z - 0.19, 0.17, 0.2, 0.09)),
}
const TAILS: Record<PajamaKind, Solid> = {
  oso: (x, y, z) => ball(x, y - 0.4, z + 0.29, 0.1),
  conejo: (x, y, z) => ball(x, y - 0.4, z + 0.29, 0.13) - curls(x, y, z, 30, 0.015),
  cerdo: (x, y, z) => hypot(hypot(x, y - 0.42) - 0.07, z + 0.28) - 0.03,
}
/** manga abombada del vestido */
const puff = (): Recipe => recipe((x, y, z) => egg(x, y, z, 0.105, 0.1, 0.105), [-0.17, -0.17, -0.17], [0.17, 0.17, 0.17], 0.024)
const garment = (kind: Outfit): Required<Pieces> => (kind in OUTFITS ? OUTFITS[kind as keyof typeof OUTFITS] : PAJAMA)

/** La falda va aparte, con origen en la cintura: así puede aplastarse al sentarse. */
const SKIRTS: Record<"vestido" | "qipao", Recipe> = {
  qipao: recipe(
    (x, y, z) => smax(cone(x, y, z / 0.86, -0.22, 0.05, 0.255, 0.225), -0.3 - y, 0.03),
    [-0.4, -0.4, -0.4],
    [0.4, 0.34, 0.4],
  ),
  vestido: recipe(
    (x, y, z) => {
      const q = hypot(x, z * 1.06)
      const a = atan2(x, z)
      const t = clamp(-y / 0.32)
      const flare = (q - 0.215 - 0.24 * t ** 0.8 - 0.03 * t * sin(a * 9)) * 0.72
      return smax(smax(flare, -0.31 - 0.012 * sin(a * 18) - y, 0.04), y - 0.04, 0.03)
    },
    [-0.6, -0.45, -0.6],
    [0.6, 0.15, 0.6],
    0.032,
  ),
}

/* ───────── brazos, manos y pies ───────── */

const limb = (r: number, length: number): Recipe =>
  recipe(
    (x, y, z) => capsule(x, y, z, 0, 0, 0, 0, -length, 0, r),
    [-r - 0.06, -length - r - 0.06, -r - 0.06],
    [r + 0.06, r + 0.06, r + 0.06],
    0.028,
  )
const cuff = (r: number): Recipe =>
  recipe((x, y, z) => torus(x, y, z, r - 0.02, 0.03), [-0.2, -0.08, -0.2], [0.2, 0.08, 0.2], 0.022)
const hand = (): Recipe =>
  recipe(
    (x, y, z) => smin(egg(x, y + 0.055, z, 0.078, 0.09, 0.075), egg(x, y + 0.03, z - 0.075, 0.032, 0.05, 0.035), 0.04),
    [-0.16, -0.22, -0.16],
    [0.16, 0.12, 0.2],
    0.022,
  )
const shoe = (): Recipe =>
  recipe(
    (x, y, z) =>
      smax(smin(egg(x, y + 0.01, z - 0.055, 0.118, 0.092, 0.17), cone(x, y, z, 0.02, 0.07, 0.092, 0.09), 0.05), -0.075 - y, 0.03),
    [-0.2, -0.16, -0.2],
    [0.2, 0.2, 0.3],
    0.024,
  )
const sole = (): Recipe =>
  recipe(
    (x, y, z) => smax(egg(x, y + 0.03, z - 0.055, 0.128, 0.1, 0.182), smax(y + 0.045, -0.09 - y, 0.015), 0.015),
    [-0.2, -0.16, -0.2],
    [0.2, 0.1, 0.3],
    0.024,
  )

/* ───────── accesorios ───────── */

/** corazón plano de lado ~1 */
const heart2 = (x: number, y: number) => {
  x = abs(x)
  y += 0.55
  if (x + y > 1) return hypot(x - 0.25, y - 0.75) - 0.3535
  const k = max(x + y, 0) / 2
  return sqrt(min(x * x + (y - 1) ** 2, (x - k) ** 2 + (y - k) ** 2)) * sign(x - y)
}

/** mitad de la distancia entre los ojos: las gafas y la cara la comparten */
export const EYE = { x: 0.225, y: -0.075 }

export type GlassesKind = Exclude<Look["glasses"], "nada">
const LENSES: Record<GlassesKind, (u: number, v: number) => number> = {
  redondas: (u, v) => hypot(u, v) - 0.165,
  cuadradas: (u, v) => box(u, v, 0, 0.17, 0.13, 1, 0.05),
  corazon: (u, v) => heart2(u / 0.21, v / 0.21) * 0.21,
}
const glasses = (kind: GlassesKind): Recipe =>
  recipe(
    (x, y, z) => {
      const ax = abs(x)
      const bend = z + 0.35 * ax * ax
      const rim = hypot(LENSES[kind](ax - EYE.x, y), bend) - 0.02
      const bridge = hypot(y - 0.03 - 0.02 * cos(x * 20), bend) - 0.016 + max(0, ax - EYE.x + 0.15) * 2
      return min(rim, bridge, capsule(ax, y, z, 0.42, 0.03, -0.07, 0.6, 0, -0.42, 0.016))
    },
    [-0.68, -0.26, -0.5],
    [0.68, 0.26, 0.08],
    0.017,
  )

const NECKWEAR: Record<Exclude<Look["neck"], "nada">, Recipe> = {
  bufanda: cloth((x, y, z) => {
    const knit = 0.012 * abs(sin(atan2(x, z) * 12))
    const end = box((x - 0.13) * 0.97 + (y - 0.62) * 0.14, y - 0.62, z - 0.27 + (0.62 - y) * 0.1, 0.075, 0.19, 0.035, 0.03)
    return smin(torus(x, y - 0.85, z / 0.95, 0.19, 0.075) + knit, end + 0.008 * abs(sin(y * 50)), 0.03)
  }, 0.026),
  collar: cloth((x, y, z) => {
    const cord = hypot(hypot(x, z / 0.95) - 0.2, y - 0.82 + 0.35 * max(z, 0)) - 0.012
    return min(cord, max(heart2(x / 0.1, (y - 0.735) / 0.1) * 0.1, abs(z - 0.245) - 0.02) - 0.008)
  }, 0.017),
}

const heart = (): Recipe =>
  recipe((x, y, z) => smax(heart2(x, y) + 0.1, abs(z) - 0.16, 0.24) - 0.02, [-0.9, -0.85, -0.3], [0.9, 0.85, 0.3], 0.045)

const star = (): Recipe =>
  recipe(
    (x, y, z) => {
      const b = abs(sector(atan2(x, y), 5))
      const q = hypot(x, y)
      return max(q * cos(b) * 0.62 + q * sin(b) * 1.05 - 0.52, abs(z) - 0.2) * 0.75 - 0.06
    },
    [-1.1, -1.1, -0.4],
    [1.1, 1.1, 0.4],
    0.055,
  )

const dot = (): Recipe => recipe((x, y, z) => egg(x, y, z, 0.045, 0.045, 0.03), [-0.08, -0.08, -0.06], [0.08, 0.08, 0.06], 0.012)

/* ───────── cosas que llevan en la mano ───────── */

const HANDHELDS = {
  magnifierFrame: recipe(
    (x, y, z) => min(hypot(hypot(x, y - 0.3) - 0.17, z) - 0.03, capsule(x, y, z, 0, 0.1, 0, 0, -0.12, 0, 0.032, 0.04)),
    [-0.25, -0.2, -0.08],
    [0.25, 0.55, 0.08],
    0.018,
  ),
  magnifierGlass: recipe((x, y, z) => egg(x, y - 0.3, z, 0.165, 0.165, 0.022), [-0.2, 0.1, -0.05], [0.2, 0.5, 0.05], 0.018),
  pencilBody: recipe((x, y, z) => capsule(x, y, z, 0, -0.08, 0, 0, 0.32, 0, 0.042), [-0.1, -0.15, -0.1], [0.1, 0.4, 0.1], 0.018),
  pencilTip: recipe((x, y, z) => cone(x, y, z, -0.24, -0.11, 0.008, 0.043), [-0.1, -0.3, -0.1], [0.1, -0.02, 0.1], 0.014),
  pencilEraser: recipe((x, y, z) => capsule(x, y, z, 0, 0.33, 0, 0, 0.38, 0, 0.044), [-0.1, 0.25, -0.1], [0.1, 0.45, 0.1], 0.016),
  envelope: recipe((x, y, z) => box(x, y - 0.12, z, 0.25, 0.17, 0.028, 0.02), [-0.32, -0.12, -0.08], [0.32, 0.36, 0.08], 0.024),
  envelopeSeal: recipe(
    (x, y, z) => max(heart2(x / 0.11, (y - 0.12) / 0.11) * 0.11, abs(z) - 0.045),
    [-0.15, -0.02, -0.08],
    [0.15, 0.25, 0.08],
    0.013,
  ),
  bookCover: recipe(
    (x, y, z) => box(abs(x) - 0.17, y - 0.1, z + abs(x) * 0.45 - 0.06, 0.18, 0.21, 0.022, 0.015) * 0.9,
    [-0.42, -0.18, -0.2],
    [0.42, 0.38, 0.14],
    0.02,
  ),
  bookPages: recipe(
    (x, y, z) => box(abs(x) - 0.155, y - 0.1, z + abs(x) * 0.45 - 0.005, 0.155, 0.185, 0.03, 0.02) * 0.9,
    [-0.42, -0.18, -0.24],
    [0.42, 0.38, 0.14],
    0.02,
  ),
  mug: recipe(
    (x, y, z) =>
      smin(smax(hypot(x, z) - 0.11, abs(y - 0.08) - 0.11, 0.03), hypot(hypot(x - 0.12, y - 0.08) - 0.06, z) - 0.02, 0.01),
    [-0.18, -0.08, -0.16],
    [0.26, 0.24, 0.16],
    0.018,
  ),
  mugDrink: recipe((x, y, z) => egg(x, y - 0.185, z, 0.088, 0.018, 0.088), [-0.12, 0.14, -0.12], [0.12, 0.24, 0.12], 0.014),
  giftBox: recipe((x, y, z) => box(x, y, z, 0.2, 0.18, 0.2, 0.03), [-0.27, -0.25, -0.27], [0.27, 0.25, 0.27], 0.03),
  giftRibbon: recipe(
    (x, y, z) => {
      const ax = abs(x)
      const ribbon = max(box(x, y, z, 0.21, 0.19, 0.21, 0.03), min(ax, abs(z)) - 0.035)
      return min(ribbon, smin(egg(ax - 0.09, y - 0.25, z, 0.09, 0.06, 0.04), ball(x, y - 0.22, z, 0.045), 0.02))
    },
    [-0.27, -0.25, -0.27],
    [0.27, 0.36, 0.27],
    0.022,
  ),
}

/* ───────── catálogo ───────── */

/** Todo lo que se puede pedir esculpir, por nombre: así el pedido viaja al worker como texto. */
export const SHAPES = {
  head,
  hair,
  fringe,
  hat: (kind: HatKind, shape: HeadShape) => HATS[kind](skull(shape)).main,
  hatTrim: (kind: HatKind, shape: HeadShape) => HATS[kind](skull(shape)).trim!,
  flower,
  dot,
  hood,
  hoodTrim,
  garment: (kind: Outfit) => garment(kind).main,
  garmentTrim: (kind: Outfit) => garment(kind).trim,
  garmentButtons: () => cloth((x, y, z) => ball(abs(x) - 0.115, y - 0.685, z - 0.245, 0.03), 0.02),
  puff,
  tail: (kind: PajamaKind) => cloth(TAILS[kind], 0.024),
  pants: () => cloth((x, y, z) => smax(body(x, y, z, 0.012), y - 0.52, 0.03)),
  skirt: (kind: keyof typeof SKIRTS) => SKIRTS[kind],
  limb,
  cuff,
  hand,
  shoe,
  sole,
  glasses,
  neckwear: (kind: keyof typeof NECKWEAR) => NECKWEAR[kind],
  heart,
  star,
  handheld: (kind: keyof typeof HANDHELDS) => HANDHELDS[kind],
}
export type ShapeName = keyof typeof SHAPES
/** nombre de la pieza y sus opciones, ej. ["hair", "afro", "redonda", false] */
export type Part = { [K in ShapeName]: [K, ...Parameters<(typeof SHAPES)[K]>] }[ShapeName]

export const recipeOf = ([name, ...options]: Part): Recipe => (SHAPES[name] as (...options: unknown[]) => Recipe)(...options)
export const partKey = (part: Part): string => part.join(":")
