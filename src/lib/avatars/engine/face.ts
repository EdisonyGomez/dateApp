/** La cara: una calcomanía pegada a la cabeza con cejas, boca, rubor y barba. Los ojos abiertos son 3D (avatar.ts). */

import { BufferGeometry, CanvasTexture, Float32BufferAttribute, Mesh, MeshBasicMaterial, SRGBColorSpace } from "three"
import { HAIR_COLORS, SKINS, type Look } from "../look"
import { EXPRESSIONS, isShut, type Expression, type MouthKind } from "./expressions"
import type { FaceName } from "./moves"
import { onFront } from "./sdf"
import { EYE, skull } from "./shapes"

/** zona de la cabeza que cubre la calcomanía, en unidades del muñeco */
const HALF_WIDTH = 0.56
const TOP = 0.42
const BOTTOM = -0.5
const WIDTH_PX = 520
const PX_PER_UNIT = WIDTH_PX / (HALF_WIDTH * 2)
const HEIGHT_PX = Math.round((TOP - BOTTOM) * PX_PER_UNIT)
const INK = "#4a2433"

/* ───────── dónde se pega ───────── */

const COLUMNS = 30
const ROWS = 26
const patches = new Map<Look["shape"], BufferGeometry>()

/** Una rejilla que sigue la curva de la cabeza, apenas por encima de la piel. */
function patchOn(shape: Look["shape"]): BufferGeometry {
  const known = patches.get(shape)
  if (known) return known

  const H = skull(shape)
  const [position, uv, index]: number[][] = [[], [], []]
  for (let j = 0; j <= ROWS; j++)
    for (let i = 0; i <= COLUMNS; i++) {
      let x = -HALF_WIDTH + (2 * HALF_WIDTH * i) / COLUMNS
      let y = BOTTOM + ((TOP - BOTTOM) * j) / ROWS
      // lo que cae fuera de la silueta se recoge hasta el borde de la cabeza
      for (let step = 0; step < 6; step++) {
        const d = H(x, y, 0.04)
        if (d < -0.004) break
        const gx = H(x + 0.01, y, 0.04) - H(x - 0.01, y, 0.04)
        const gy = H(x, y + 0.01, 0.04) - H(x, y - 0.01, 0.04)
        const length = Math.hypot(gx, gy) || 1
        x -= (gx / length) * (d + 0.008)
        y -= (gy / length) * (d + 0.008)
      }
      const { point, normal } = onFront(H, x, y)
      position.push(...point.map((value, axis) => value + normal[axis] * 0.006))
      uv.push((x + HALF_WIDTH) / (2 * HALF_WIDTH), (y - BOTTOM) / (TOP - BOTTOM))
      if (i < COLUMNS && j < ROWS) {
        const a = j * (COLUMNS + 1) + i
        const b = a + COLUMNS + 1
        index.push(a, a + 1, b + 1, a, b + 1, b)
      }
    }
  const geometry = new BufferGeometry()
  geometry.setAttribute("position", new Float32BufferAttribute(position, 3))
  geometry.setAttribute("uv", new Float32BufferAttribute(uv, 2))
  geometry.setIndex(index)
  patches.set(shape, geometry)
  return geometry
}

/* ───────── pincel ───────── */

/** Dibuja en unidades del muñeco (y hacia arriba) sobre un lienzo de píxeles. */
class Brush {
  constructor(readonly ctx: CanvasRenderingContext2D) {}

  readonly x = (x: number) => (x + HALF_WIDTH) * PX_PER_UNIT
  readonly y = (y: number) => (TOP - y) * PX_PER_UNIT
  readonly size = (units: number) => units * PX_PER_UNIT

  from(x: number, y: number) {
    this.ctx.moveTo(this.x(x), this.y(y))
  }
  to(x: number, y: number) {
    this.ctx.lineTo(this.x(x), this.y(y))
  }
  curve(cx: number, cy: number, x: number, y: number) {
    this.ctx.quadraticCurveTo(this.x(cx), this.y(cy), this.x(x), this.y(y))
  }
  bezier(ax: number, ay: number, bx: number, by: number, x: number, y: number) {
    this.ctx.bezierCurveTo(this.x(ax), this.y(ay), this.x(bx), this.y(by), this.x(x), this.y(y))
  }
  oval(x: number, y: number, rx: number, ry = rx) {
    this.ctx.ellipse(this.x(x), this.y(y), this.size(rx), this.size(ry), 0, 0, Math.PI * 2)
  }
  line(color: string, width: number, path: () => void) {
    this.ctx.strokeStyle = color
    this.ctx.lineWidth = this.size(width)
    this.ctx.beginPath()
    path()
    this.ctx.stroke()
  }
  /** Rectángulo de esquinas redondas desde su esquina de arriba a la izquierda. */
  block(x: number, y: number, width: number, height: number, radius: number) {
    const [left, top, right, bottom] = [this.x(x), this.y(y), this.x(x + width), this.y(y - height)]
    const r = this.size(radius)
    this.ctx.moveTo(left + r, top)
    this.ctx.arcTo(right, top, right, bottom, r)
    this.ctx.arcTo(right, bottom, left, bottom, r)
    this.ctx.arcTo(left, bottom, left, top, r)
    this.ctx.arcTo(left, top, right, top, r)
    this.ctx.closePath()
  }
  fill(color: string | CanvasGradient, path: () => void) {
    this.ctx.fillStyle = color
    this.ctx.beginPath()
    path()
    this.ctx.fill()
  }
  /** lo mismo a los dos lados de la cara */
  mirrored(draw: (side: number) => void) {
    draw(-1)
    draw(1)
  }
}

/* ───────── rasgos ───────── */

function blush(b: Brush, strength: number) {
  const pink = (alpha: number) => `rgba(255,96,130,${alpha})`
  const alpha = 0.42 * strength
  b.mirrored((side) => {
    const [x, y] = [b.x(side * 0.375), b.y(-0.205)]
    const glow = b.ctx.createRadialGradient(x, y, 0, x, y, b.size(0.11))
    glow.addColorStop(0, pink(Math.min(alpha, 0.85)))
    glow.addColorStop(0.55, pink(Math.min(alpha * 0.7, 0.6)))
    glow.addColorStop(1, pink(0))
    b.fill(glow, () => b.oval(side * 0.375, -0.205, 0.115, 0.08))
  })
}

const FRECKLES = [
  [0.29, -0.17],
  [0.35, -0.2],
  [0.31, -0.225],
  [0.41, -0.175],
  [0.39, -0.225],
]
function skinMarks(b: Brush, { extra }: Look) {
  if (extra === "pecas") {
    b.mirrored((side) => FRECKLES.forEach(([x, y]) => b.fill("rgba(150,80,50,.55)", () => b.oval(side * x, y, 0.011))))
  }
  if (extra === "lunar") b.fill("#5a3030", () => b.oval(0.16, -0.31, 0.013))
}

function facialHair(b: Brush, { extra, skin }: Look, color: string) {
  if (extra === "bigote") {
    b.mirrored((side) =>
      b.fill(color, () => {
        b.from(0, -0.19)
        b.curve(side * 0.08, -0.165, side * 0.17, -0.235)
        b.curve(side * 0.06, -0.265, 0, -0.225)
      }),
    )
  }
  if (extra === "barba") {
    b.ctx.globalAlpha = 0.96
    b.fill(color, () => {
      b.from(-0.56, -0.06)
      b.bezier(-0.47, -0.1, -0.44, -0.27, -0.2, -0.215)
      b.curve(0, -0.16, 0.2, -0.215)
      b.bezier(0.44, -0.27, 0.47, -0.1, 0.56, -0.06)
      b.to(0.56, BOTTOM)
      b.to(-0.56, BOTTOM)
    })
    b.ctx.globalAlpha = 1
  }
  if (extra === "candado") b.fill(color, () => b.block(-0.14, -0.215, 0.28, 0.25, 0.1))
  // alrededor de la boca queda la piel a la vista
  if (extra === "barba" || extra === "candado") b.fill(SKINS[skin][0], () => b.oval(0, -0.285, 0.085, 0.058))
}

const nose = (b: Brush, color: string) =>
  b.line(color, 0.02, () => {
    b.from(-0.02, -0.165)
    b.curve(0, -0.182, 0.02, -0.165)
  })

const BROW_WIDTH: Record<Look["brows"], number> = { suaves: 0.022, rectas: 0.028, gruesas: 0.044 }
function brows(b: Brush, { brows: kind }: Look, color: string, { brow = 0, tilt = 0, uneven = 0 }: Expression) {
  const arch = kind === "rectas" ? 0.008 : 0.028
  b.mirrored((side) => {
    const y = 0.105 + brow + (side > 0 ? uneven : 0)
    b.line(color, BROW_WIDTH[kind], () => {
      b.from(side * 0.145, y + tilt * 0.09)
      b.curve(side * 0.225, y + arch, side * 0.31, y - tilt * 0.09)
    })
  })
}

function shutEye(b: Brush, side: number, lashes: boolean, smiling: boolean) {
  const [x, y] = [side * EYE.x, EYE.y]
  const up = smiling ? 1 : -1
  b.line(INK, 0.03, () => {
    b.from(x - 0.085, y - up * 0.03)
    b.curve(x, y + up * 0.075, x + 0.085, y - up * 0.03)
  })
  if (!lashes || smiling) return
  for (const k of [0.4, 0.85]) {
    b.line(INK, 0.02, () => {
      b.from(side * (EYE.x + 0.085 * k), y + 0.03 - 0.075 * (1 - k * k) * 0.9)
      b.to(side * (EYE.x + 0.085 * k + 0.035), y - 0.035 - 0.05 * (1 - k))
    })
  }
}

/** Pestañas y párpados alrededor del ojo 3D. */
function openEye(b: Brush, side: number, kind: Look["eyes"], lid: number) {
  const { x, y } = EYE
  if (kind === "pestanas") {
    b.line(INK, 0.03, () => {
      b.from(side * (x - 0.075), y + 0.085 * lid)
      b.curve(side * (x + 0.02), y + 0.15 * lid, side * (x + 0.105), y + 0.055 * lid)
    })
    for (const [dx, dy] of [
      [0.1, 0.055],
      [0.075, 0.095],
    ]) {
      b.line(INK, 0.021, () => {
        b.from(side * (x + dx), y + dy * lid)
        b.to(side * (x + dx + 0.05), y + dy * lid + 0.03)
      })
    }
  }
  if (kind === "serenos") {
    b.line(INK, 0.034, () => {
      b.from(side * (x - 0.095), y + 0.035 * lid)
      b.curve(side * x, y + 0.1 * lid, side * (x + 0.1), y + 0.025 * lid)
    })
  }
  // ojos a medio cerrar
  if (lid < 0.6) {
    b.line(INK, 0.024, () => {
      b.from(side * x - 0.095, y + 0.06 * lid)
      b.to(side * x + 0.095, y + 0.06 * lid)
    })
  }
}

const drop = (b: Brush, x: number, top: number, width: number, length: number) =>
  b.fill("#9fdcff", () => {
    b.from(x, top)
    b.bezier(x - width, top - length, x + width, top - length, x, top)
  })

/* ───────── bocas ───────── */

const MOUTH_Y = -0.27
/** boca de una sola curva: extremos en ±w */
const curveMouth = (w: number, ends: number, middle: number, width: number) => (b: Brush) =>
  b.line(INK, width, () => {
    b.from(-w, MOUTH_Y + ends)
    b.curve(0, MOUTH_Y + middle, w, MOUTH_Y + ends)
  })
const roundMouth = (r: number) => (b: Brush) => {
  const shape = () => b.oval(0, MOUTH_Y, r * 0.85, r)
  b.fill("#7a2338", shape)
  b.line(INK, 0.016, shape)
}

const MOUTHS: Record<MouthKind, (b: Brush) => void> = {
  smile: curveMouth(0.065, 0.012, -0.05, 0.022),
  grin: curveMouth(0.1, 0.02, -0.07, 0.024),
  sad: curveMouth(0.06, -0.025, 0.03, 0.022),
  flat: curveMouth(0.045, 0, 0, 0.022),
  side: (b) =>
    b.line(INK, 0.022, () => {
      b.from(-0.02, MOUTH_Y)
      b.curve(0.04, MOUTH_Y - 0.01, 0.09, MOUTH_Y + 0.018)
    }),
  wavy: (b) =>
    b.line(INK, 0.022, () => {
      b.from(-0.08, MOUTH_Y)
      b.bezier(-0.05, MOUTH_Y + 0.04, -0.03, MOUTH_Y - 0.04, 0, MOUTH_Y)
      b.bezier(0.03, MOUTH_Y + 0.04, 0.05, MOUTH_Y - 0.04, 0.08, MOUTH_Y)
    }),
  kiss: (b) => {
    b.fill("#e4496f", () => b.oval(0, MOUTH_Y + 0.012, 0.03, 0.022))
    b.fill("#e4496f", () => b.oval(0, MOUTH_Y - 0.018, 0.027, 0.02))
  },
  o: roundMouth(0.026),
  O: roundMouth(0.046),
  open: (b) => {
    const shape = () => {
      b.from(-0.095, MOUTH_Y + 0.032)
      b.curve(0, MOUTH_Y + 0.01, 0.095, MOUTH_Y + 0.032)
      b.bezier(0.085, MOUTH_Y - 0.095, -0.085, MOUTH_Y - 0.095, -0.095, MOUTH_Y + 0.032)
    }
    b.fill("#8a2540", shape)
    // lengua y dientes, sin salirse de la boca
    b.ctx.save()
    b.ctx.beginPath()
    shape()
    b.ctx.clip()
    b.fill("#ff7f95", () => b.oval(0, MOUTH_Y - 0.07, 0.06, 0.04))
    b.fill("#fff", () => b.ctx.rect(b.x(-0.07), b.y(MOUTH_Y + 0.04), b.size(0.14), b.size(0.03)))
    b.ctx.restore()
    b.line(INK, 0.018, shape)
  },
  tongue: (b) => {
    curveMouth(0.065, 0.01, -0.03, 0.022)(b)
    b.fill("#ff7f95", () => b.oval(0.045, MOUTH_Y - 0.022, 0.026, 0.028))
    b.line(INK, 0.013, () => b.ctx.arc(b.x(0.045), b.y(MOUTH_Y - 0.022), b.size(0.027), 0.1, 3))
  },
}

/* ───────── la calcomanía ───────── */

export class Face {
  readonly mesh: Mesh<BufferGeometry, MeshBasicMaterial>
  readonly #brush: Brush
  readonly #texture: CanvasTexture
  #look: Look
  #drawn = ""

  constructor(look: Look) {
    const canvas = document.createElement("canvas")
    canvas.width = WIDTH_PX
    canvas.height = HEIGHT_PX
    const ctx = canvas.getContext("2d")!
    ctx.lineCap = ctx.lineJoin = "round"
    this.#brush = new Brush(ctx)
    this.#texture = new CanvasTexture(canvas)
    this.#texture.colorSpace = SRGBColorSpace
    this.#texture.anisotropy = 4
    this.#look = look
    this.mesh = new Mesh(
      patchOn(look.shape),
      new MeshBasicMaterial({
        map: this.#texture,
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      }),
    )
    this.mesh.renderOrder = 2
  }

  wear(look: Look) {
    this.#look = look
    this.#drawn = ""
    this.mesh.geometry = patchOn(look.shape)
  }

  show(name: FaceName) {
    if (this.#drawn === name) return
    this.#drawn = name
    const [b, look, expression] = [this.#brush, this.#look, EXPRESSIONS[name]]
    const hairColor = look.hair === "calvo" ? HAIR_COLORS.espresso : HAIR_COLORS[look.hairColor]

    b.ctx.clearRect(0, 0, WIDTH_PX, HEIGHT_PX)
    blush(b, expression.blush ?? 1)
    skinMarks(b, look)
    facialHair(b, look, hairColor)
    nose(b, SKINS[look.skin][1])
    brows(b, look, hairColor, expression)
    b.mirrored((side) => {
      if (isShut(expression, side)) shutEye(b, side, look.eyes === "pestanas", expression.eyes !== "closed")
      else openEye(b, side, look.eyes, expression.lid ?? 1)
    })
    if (expression.tear) drop(b, -0.3, -0.15, 0.07, 0.1)
    if (expression.sweat) drop(b, 0.42, 0.17, 0.08, 0.12)
    MOUTHS[expression.mouth](b)
    this.#texture.needsUpdate = true
  }

  dispose() {
    this.#texture.dispose()
    this.mesh.material.dispose()
  }
}
