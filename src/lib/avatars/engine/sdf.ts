/**
 * Escultor: cada pieza se describe con una función que dice a qué distancia está un
 * punto de su superficie (negativa = adentro) y aquí se convierte en una malla lisa
 * (surface nets). Así las piezas se funden entre sí como plastilina.
 */

export type Solid = (x: number, y: number, z: number) => number
export type Point = [number, number, number]

export interface MeshData {
  position: Float32Array
  normal: Float32Array
  index: Uint32Array
}

/* ───────── números ───────── */

export const clamp = (x: number, low = 0, high = 1) => Math.min(Math.max(x, low), high)
export const smooth = (from: number, to: number, x: number) => {
  const t = clamp((x - from) / (to - from))
  return t * t * (3 - 2 * t)
}
export const mix = (a: number, b: number, t: number) => a + (b - a) * t

/** Unión suave; `k` = tamaño del filete entre las dos piezas. */
export const smin = (a: number, b: number, k: number) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k
  return Math.min(a, b) - h * h * k * 0.25
}
/** Corte suave. */
export const smax = (a: number, b: number, k: number) => -smin(-a, -b, k)

/* ───────── formas ───────── */

export const ball = (x: number, y: number, z: number, r: number) => Math.sqrt(x * x + y * y + z * z) - r

export const egg = (x: number, y: number, z: number, a: number, b: number, c: number) => {
  const k0 = Math.hypot(x / a, y / b, z / c)
  const k1 = Math.hypot(x / (a * a), y / (b * b), z / (c * c))
  return k1 < 1e-6 ? -Math.min(a, b, c) : (k0 * (k0 - 1)) / k1
}

export const box = (x: number, y: number, z: number, a: number, b: number, c: number, r: number) => {
  const qx = Math.abs(x) - a + r
  const qy = Math.abs(y) - b + r
  const qz = Math.abs(z) - c + r
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r
}

/** Cono redondeado vertical: radio r1 en y=a, r2 en y=b. */
export const cone = (x: number, y: number, z: number, a: number, b: number, r1: number, r2: number) => {
  const h = b - a
  const q = Math.hypot(x, z)
  const v = y - a
  const s = (r1 - r2) / h
  const c = Math.sqrt(1 - s * s)
  const k = -s * q + c * v
  if (k < 0) return Math.hypot(q, v) - r1
  if (k > c * h) return Math.hypot(q, v - h) - r2
  return c * q + s * v - r1
}

export const capsule = (
  x: number,
  y: number,
  z: number,
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  r1: number,
  r2 = r1,
) => {
  const [ux, uy, uz] = [bx - ax, by - ay, bz - az]
  const [px, py, pz] = [x - ax, y - ay, z - az]
  const t = clamp((px * ux + py * uy + pz * uz) / (ux * ux + uy * uy + uz * uz))
  return Math.hypot(px - ux * t, py - uy * t, pz - uz * t) - mix(r1, r2, t)
}

export const torus = (x: number, y: number, z: number, ring: number, r: number) => Math.hypot(Math.hypot(x, z) - ring, y) - r

/** repite algo `n` veces alrededor de un círculo */
export const sector = (angle: number, n: number, offset = 0) => {
  const step = (Math.PI * 2) / n
  return ((((angle + offset + step / 2) % step) + step) % step) - step / 2
}

/** corazón plano de lado ~1 */
export const heart2 = (x: number, y: number) => {
  x = Math.abs(x)
  y += 0.55
  if (x + y > 1) return Math.hypot(x - 0.25, y - 0.75) - 0.3535
  const k = Math.max(x + y, 0) / 2
  return Math.sqrt(Math.min(x * x + (y - 1) ** 2, (x - k) ** 2 + (y - k) ** 2)) * Math.sign(x - y)
}

/* ───────── malla ───────── */

const CORNERS: Point[] = [
  [0, 0, 0],
  [1, 0, 0],
  [0, 1, 0],
  [1, 1, 0],
  [0, 0, 1],
  [1, 0, 1],
  [0, 1, 1],
  [1, 1, 1],
]
const EDGES = [
  [0, 1],
  [2, 3],
  [4, 5],
  [6, 7],
  [0, 2],
  [1, 3],
  [4, 6],
  [5, 7],
  [0, 4],
  [1, 5],
  [2, 6],
  [3, 7],
]
const BLOCK = 6
const STEP = 0.004

/** Hacia dónde crece la distancia: la normal de la superficie. */
function gradient(f: Solid, x: number, y: number, z: number): Point {
  const a = f(x + STEP, y, z) - f(x - STEP, y, z)
  const b = f(x, y + STEP, z) - f(x, y - STEP, z)
  const c = f(x, y, z + STEP) - f(x, y, z - STEP)
  const length = Math.hypot(a, b, c) || 1
  return [a / length, b / length, c / length]
}

export function sculpt(f: Solid, min: Point, max: Point, cell: number): MeshData {
  const [nx, ny, nz] = [0, 1, 2].map((i) => Math.ceil((max[i] - min[i]) / cell) + 1)
  const sy = nx
  const sz = nx * ny
  const field = new Float32Array(nx * ny * nz)

  // Los bloques lejos de la superficie no se muestrean: es casi todo el volumen.
  const reach = ((Math.sqrt(3) * BLOCK * cell) / 2) * 1.7
  const half = (BLOCK - 1) / 2
  for (let K = 0; K < nz; K += BLOCK)
    for (let J = 0; J < ny; J += BLOCK)
      for (let I = 0; I < nx; I += BLOCK) {
        const far = f(min[0] + (I + half) * cell, min[1] + (J + half) * cell, min[2] + (K + half) * cell)
        const skip = Math.abs(far) > reach
        for (let k = K; k < Math.min(K + BLOCK, nz); k++)
          for (let j = J; j < Math.min(J + BLOCK, ny); j++)
            for (let i = I; i < Math.min(I + BLOCK, nx); i++)
              field[i + j * sy + k * sz] = skip ? far : f(min[0] + i * cell, min[1] + j * cell, min[2] + k * cell)
      }

  // Un vértice por cada celda que la superficie atraviesa.
  const vertexAt = new Int32Array(field.length).fill(-1)
  const points: number[] = []
  const value = new Float32Array(8)
  const offset = CORNERS.map((c) => c[0] + c[1] * sy + c[2] * sz)
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        const o = i + j * sy + k * sz
        let inside = 0
        for (let c = 0; c < 8; c++) if ((value[c] = field[o + offset[c]]) < 0) inside++
        if (!inside || inside === 8) continue
        let [ax, ay, az, crossings] = [0, 0, 0, 0]
        for (const [a, b] of EDGES)
          if (value[a] < 0 !== value[b] < 0) {
            const t = value[a] / (value[a] - value[b])
            crossings++
            ax += CORNERS[a][0] + t * (CORNERS[b][0] - CORNERS[a][0])
            ay += CORNERS[a][1] + t * (CORNERS[b][1] - CORNERS[a][1])
            az += CORNERS[a][2] + t * (CORNERS[b][2] - CORNERS[a][2])
          }
        vertexAt[o] = points.length / 3
        points.push(
          min[0] + (i + ax / crossings) * cell,
          min[1] + (j + ay / crossings) * cell,
          min[2] + (k + az / crossings) * cell,
        )
      }

  // Cada vértice se apoya en la superficie exacta: sin esto se nota la cuadrícula.
  const position = new Float32Array(points)
  const normal = new Float32Array(points.length)
  for (let q = 0; q < points.length; q += 3) {
    let [x, y, z] = [position[q], position[q + 1], position[q + 2]]
    const g = gradient(f, x, y, z)
    const d = clamp(f(x, y, z), -cell, cell)
    x -= g[0] * d
    y -= g[1] * d
    z -= g[2] * d
    position.set([x, y, z], q)
    normal.set(gradient(f, x, y, z), q)
  }

  // El sentido de cada cara lo da qué lado del cruce está adentro. Deducirlo de las normales falla en los bordes finos.
  const index: number[] = []
  const length = (a: number, b: number) =>
    (position[a * 3] - position[b * 3]) ** 2 +
    (position[a * 3 + 1] - position[b * 3 + 1]) ** 2 +
    (position[a * 3 + 2] - position[b * 3 + 2]) ** 2
  const quad = (a: number, b: number, c: number, d: number, outward: boolean) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return
    if (!outward) [b, d] = [d, b]
    // por la diagonal corta los dos triángulos se pliegan menos
    if (length(a, c) <= length(b, d)) index.push(a, b, c, a, c, d)
    else index.push(a, b, d, b, c, d)
  }
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const o = i + j * sy + k * sz
        const inside = field[o] < 0
        if (inside !== field[o + 1] < 0) quad(vertexAt[o - sy - sz], vertexAt[o - sz], vertexAt[o], vertexAt[o - sy], inside)
        if (inside !== field[o + sy] < 0) quad(vertexAt[o - 1 - sz], vertexAt[o - sz], vertexAt[o], vertexAt[o - 1], !inside)
        if (inside !== field[o + sz] < 0) quad(vertexAt[o - 1 - sy], vertexAt[o - sy], vertexAt[o], vertexAt[o - 1], inside)
      }
  return { position, normal, index: new Uint32Array(index) }
}

/** Punto de la superficie visto de frente en (x, y), con su normal: ahí se apoyan los rasgos. */
export function onFront(f: Solid, x: number, y: number): { point: Point; normal: Point } {
  let [inside, outside] = [0, 1.5]
  for (let i = 0; i < 26; i++) {
    const middle = (inside + outside) / 2
    if (f(x, y, middle) < 0) inside = middle
    else outside = middle
  }
  return { point: [x, y, inside], normal: gradient(f, x, y, inside) }
}
