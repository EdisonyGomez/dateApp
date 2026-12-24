/**
 * Figuritas de adorno, esculpidas igual que los avatares: el pastel, el avión, la maleta…
 * Se paran en y = 0, miden ~1.6 y miran al frente (+z).
 */

import { ball, box, capsule, cone, egg, heart2, sector, smax, smin, type Point, type Solid } from "./sdf"

const { abs, sin, cos, atan2, hypot, min, max } = Math

export interface FigurePiece {
  solid: Solid
  min: Point
  max: Point
  cell: number
  color: string
  /** grosor del contorno de tinta */
  line: number
}

const LINE = 0.034
const piece = (color: string, solid: Solid, min: Point, max: Point, cell = 0.045, line = LINE): FigurePiece => ({
  solid,
  min,
  max,
  cell,
  color,
  line,
})

const MILK = "#fffaf4"
const GOLD = "#ffce4a"

/** corazón gordito de lado `size`, centrado */
const plump = (x: number, y: number, z: number, size: number, depth: number) =>
  smax(heart2(x / size, y / size) * size + 0.08, abs(z) - depth, 0.2) - 0.06

/** estrella plana de cinco puntas: radio de las puntas y de los valles */
const star2 = (x: number, y: number, tip: number, valley: number) => {
  // basta con media punta: del centro de la punta al valle
  const angle = abs(sector(atan2(x, y), 5))
  const reach = hypot(x, y)
  const [px, py] = [reach * sin(angle), reach * cos(angle)]
  const [ex, ey] = [valley * sin(Math.PI / 5), valley * cos(Math.PI / 5) - tip]
  const t = min(max((px * ex + (py - tip) * ey) / (ex * ex + ey * ey), 0), 1)
  const side = ex * (py - tip) - ey * px
  return hypot(px - ex * t, py - tip - ey * t) * Math.sign(side)
}

/** gira un punto en el plano de dos ejes */
const turn = (a: number, b: number, angle: number): [number, number] => [
  a * cos(angle) + b * sin(angle),
  b * cos(angle) - a * sin(angle),
]

/** cilindro parado, con el borde redondeado */
const drum = (x: number, y: number, z: number, radius: number, from: number, to: number, round: number) =>
  smax(hypot(x, z) - radius, abs(y - (from + to) / 2) - (to - from) / 2, round)

const plane = (fn: (u: number, v: number, z: number) => number): Solid => (x, y, z) => {
  const [a, c] = turn(x, z, 0.02)
  const [u, v] = turn(a, y - 0.98, 0.3)
  return fn(u, v, c)
}
const barbell = (fn: (along: number, across: number) => number): Solid => (x, y, z) => {
  const [a, c] = turn(x, z, 0.12)
  const [u, v] = turn(a, y - 0.66, 0.5)
  return fn(u, hypot(v, c))
}
const pill = (half: 1 | -1): Solid => (x, y, z) => {
  const [u, v] = turn(x, y - 0.74, 0.85)
  return smax(capsule(u, v, z, -0.42, 0, 0, 0.42, 0, 0, 0.35 + (half > 0 ? 0 : 0.012)), -half * u - 0.01, 0.03)
}

export const FIGURES = {
  hearts: [
    piece("#ff5c86", (x, y, z) => plump(x + 0.16, y - 0.66, z, 1.12, 0.16), [-1.05, -0.05, -0.4], [0.75, 1.45, 0.4]),
    piece("#ffb3c9", (x, y, z) => plump(x - 0.55, y - 1.12, z - 0.16, 0.62, 0.12), [0.05, 0.6, -0.2], [1.05, 1.62, 0.5]),
  ],
  star: [
    piece(
      "#6cc4f5",
      (x, y, z) => smax(star2(x, y - 0.72, 0.66, 0.36) - 0.12, abs(z) - 0.17, 0.2),
      [-1.05, -0.2, -0.4],
      [1.05, 1.75, 0.4],
    ),
    piece(MILK, (x, y, z) => egg(x + 0.2, y - 0.92, z - 0.24, 0.1, 0.07, 0.03), [-0.36, 0.78, 0.14], [-0.04, 1.06, 0.34], 0.024, 0),
  ],
  briefcase: [
    piece("#8f8cf2", (x, y, z) => box(x, y - 0.48, z, 0.76, 0.45, 0.28, 0.14), [-0.85, -0.06, -0.38], [0.85, 1.02, 0.38]),
    piece(
      "#5b56c4",
      (x, y, z) => max(hypot(hypot(x * 0.85, y - 0.94) - 0.24, z) - 0.065, 0.86 - y),
      [-0.45, 0.76, -0.14],
      [0.45, 1.32, 0.14],
      0.032,
    ),
    piece("#6e69dc", (x, y, z) => box(x, y - 0.56, z, 0.78, 0.055, 0.3, 0.04), [-0.88, 0.42, -0.4], [0.88, 0.7, 0.4], 0.034, 0),
    piece(GOLD, (x, y, z) => box(x, y - 0.55, z - 0.3, 0.11, 0.13, 0.05, 0.04), [-0.2, 0.36, 0.18], [0.2, 0.74, 0.42], 0.026, 0.02),
  ],
  alert: [
    piece("#ff8a3c", (x, y, z) => cone(x, y, z, 0.62, 1.32, 0.15, 0.27), [-0.4, 0.4, -0.4], [0.4, 1.68, 0.4]),
    piece("#ff8a3c", (x, y, z) => ball(x, y - 0.22, z, 0.21), [-0.32, -0.08, -0.32], [0.32, 0.52, 0.32], 0.034),
  ],
  cake: [
    piece("#ffc07a", (x, y, z) => drum(x, y, z, 0.72, 0, 0.62, 0.14), [-0.82, -0.08, -0.82], [0.82, 0.72, 0.82], 0.05),
    piece(
      "#ff8fb0",
      (x, y, z) => {
        // el glaseado escurre más en unas partes que en otras
        const drip = 0.13 + 0.1 * cos(atan2(x, z) * 9)
        return smax(hypot(x, z) - 0.77, max(y - 0.82, 0.62 - drip - y), 0.12) * 0.9
      },
      [-0.88, 0.28, -0.88],
      [0.88, 0.92, 0.88],
      0.045,
    ),
    piece(
      MILK,
      (x, y, z) => ball(sector(atan2(x, z), 8) * 0.56, y - 0.86, hypot(x, z) - 0.56, 0.1),
      [-0.74, 0.72, -0.74],
      [0.74, 1.02, 0.74],
      0.035,
      0.02,
    ),
    piece("#7cc7f7", (x, y, z) => capsule(x, y, z, 0, 0.8, 0, 0, 1.18, 0, 0.075), [-0.14, 0.68, -0.14], [0.14, 1.32, 0.14], 0.03),
    piece(GOLD, (x, y, z) => cone(x, y, z, 1.38, 1.58, 0.095, 0.02), [-0.16, 1.24, -0.16], [0.16, 1.68, 0.16], 0.028),
  ],
  plane: [
    piece(MILK, plane((u, v, z) => smin(capsule(u, v, z, -0.62, 0.03, 0, 0.5, 0, 0, 0.12, 0.24), ball(u - 0.56, v, z, 0.22), 0.1)), [-1.1, 0.3, -1], [1.1, 1.7, 1], 0.045),
    piece(
      "#3fc493",
      plane((u, v, z) => {
        const wing = box(u - 0.08 + abs(z) * 0.42, v + 0.04, z, 0.2 - abs(z) * 0.08, 0.045, 0.86, 0.04) * 0.85
        const tail = box(u + 0.62 + abs(z) * 0.4, v - 0.06, z, 0.12, 0.04, 0.36, 0.035) * 0.85
        const fin = box(u + 0.66 + (v - 0.2) * 0.5, v - 0.24, z, 0.13, 0.22, 0.04, 0.035) * 0.85
        return min(wing, tail, fin)
      }),
      [-1.15, 0.2, -1.1],
      [1.15, 1.7, 1.1],
      0.04,
    ),
    piece("#7cc7f7", plane((u, v, z) => egg(u - 0.56, v - 0.13, z, 0.15, 0.13, 0.17)), [-0.1, 0.8, -0.9], [1, 1.7, 0.4], 0.034, 0.018),
    piece(
      "#e4f1ff",
      (x, y, z) =>
        smin(smin(egg(x + 0.1, y - 0.2, z, 0.34, 0.2, 0.24), ball(x - 0.3, y - 0.15, z, 0.15), 0.1), ball(x + 0.46, y - 0.14, z, 0.14), 0.1),
      [-0.72, -0.08, -0.36],
      [0.6, 0.52, 0.36],
      0.045,
    ),
  ],
  ring: [
    piece(GOLD, (x, y, z) => hypot(hypot(x, y - 0.5) - 0.42, z) - 0.085, [-0.62, -0.1, -0.18], [0.62, 1.12, 0.18], 0.035),
    piece(
      "#f58ae0",
      (x, y, z) => {
        // talla de diamante: mesa plana arriba y punta abajo
        const facet = hypot(x, z) * cos(sector(atan2(x, z), 8))
        const v = y - 1.18
        return max(facet * 0.72 - v * 0.7 - 0.23, facet * 0.75 + v * 0.66 - 0.31, v - 0.2) - 0.025
      },
      [-0.5, 0.7, -0.5],
      [0.5, 1.52, 0.5],
      0.034,
    ),
  ],
  cap: [
    piece("#7f58d8", (x, y, z) => smax(hypot(x, z) - 0.46 - (0.6 - y) * 0.1, abs(y - 0.45) - 0.36, 0.1), [-0.62, 0, -0.62], [0.62, 0.92, 0.62]),
    piece(
      "#9a74ee",
      (x, y, z) => {
        const [u, v] = turn(x, z, 0.68)
        return box(u, y - 0.86, v, 0.66, 0.06, 0.66, 0.05)
      },
      [-1.05, 0.72, -1.05],
      [1.05, 1.02, 1.05],
      0.045,
    ),
    piece(
      GOLD,
      (x, y, z) =>
        min(
          capsule(x, y, z, 0, 0.95, 0, 0.6, 0.94, 0.34, 0.035),
          capsule(x, y, z, 0.6, 0.94, 0.34, 0.64, 0.5, 0.38, 0.035),
          cone(x - 0.64, y, z - 0.38, 0.28, 0.46, 0.1, 0.05),
          ball(x, y - 0.95, z, 0.07),
        ),
      [-0.14, 0.12, -0.14],
      [0.8, 1.08, 0.54],
      0.028,
      0.02,
    ),
  ],
  pill: [
    piece("#2fbcae", pill(-1), [-0.9, -0.05, -0.45], [0.9, 1.55, 0.45]),
    piece(MILK, pill(1), [-0.9, -0.05, -0.45], [0.9, 1.55, 0.45]),
  ],
  dumbbell: [
    piece(
      "#3bb6dc",
      barbell((along, across) => min(smax(across - 0.42, abs(abs(along) - 0.56) - 0.11, 0.08), smax(across - 0.29, abs(abs(along) - 0.76) - 0.1, 0.06))),
      [-1.1, -0.1, -0.85],
      [1.1, 1.45, 0.85],
      0.045,
    ),
    piece("#5e6fa8", barbell((along, across) => max(across - 0.1, abs(along) - 0.95)), [-1.05, 0, -0.75], [1.05, 1.35, 0.75], 0.036),
  ],
  mug: [
    piece(
      "#ffcf5c",
      (x, y, z) => {
        const cup = smax(hypot(x + 0.14, z) - 0.54 - y * 0.05, abs(y - 0.56) - 0.55, 0.12)
        const hollow = hypot(x + 0.14, z) - 0.46
        const handle = hypot(hypot(x - 0.5, y - 0.58) - 0.25, z) - 0.085
        return smin(max(cup, -max(hollow, 0.9 - y)), max(handle, 0.36 - x), 0.05)
      },
      [-0.88, -0.08, -0.72],
      [0.98, 1.26, 0.72],
      0.042,
    ),
    piece("#8a5a44", (x, y, z) => drum(x + 0.14, y, z, 0.47, 0.8, 0.96, 0.05), [-0.7, 0.72, -0.56], [0.42, 1.04, 0.56], 0.04, 0),
    piece(
      "#ff7d9c",
      (x, y, z) => smax(heart2((x + 0.14) / 0.42, (y - 0.54) / 0.42) * 0.42, abs(z - 0.55) - 0.05, 0.03),
      [-0.56, 0.16, 0.42],
      [0.28, 0.96, 0.7],
      0.03,
      0,
    ),
  ],
  sprout: [
    piece("#f07fb4", (x, y, z) => min(smax(hypot(x, z) - 0.3 - y * 0.28, abs(y - 0.26) - 0.26, 0.08), drum(x, y, z, 0.52, 0.42, 0.62, 0.07)), [-0.66, -0.08, -0.66], [0.66, 0.72, 0.66]),
    piece("#7a4f43", (x, y, z) => egg(x, y - 0.6, z, 0.42, 0.09, 0.42), [-0.5, 0.46, -0.5], [0.5, 0.74, 0.5], 0.036, 0),
    piece(
      "#5fc177",
      (x, y, z) => {
        const stem = capsule(x, y, z, 0, 0.6, 0, 0.03, 1.02, 0, 0.055)
        const leaf = (side: 1 | -1, size: number, lift: number) => {
          const [u, v] = turn(side * x, y - 1.02, lift)
          return egg(u - size, v - 0.12 * sin(min(max(u / size, 0), 2) * 1.5), z, size, 0.17, 0.2) * 0.8
        }
        return smin(stem, min(leaf(1, 0.4, 0.55), leaf(-1, 0.32, 0.75)), 0.05)
      },
      [-0.8, 0.5, -0.32],
      [0.96, 1.82, 0.32],
      0.04,
    ),
  ],
} satisfies Record<string, FigurePiece[]>

export type FigureName = keyof typeof FIGURES
