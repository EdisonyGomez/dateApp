/** Stickers troquelados: silueta con borde blanco y carita. Uno nuevo es una entrada más en STICKER_ART. */

import type { Sticker } from "../types"
import { INK, MILK } from "./palette"
import { circle, ellipse, heart, roundRect, withShadow, type Ctx } from "./shapes"

function face(g: Ctx, x: number, y: number, s: number) {
  for (const side of [-1, 1]) {
    circle(g, x + side * s * 0.16, y, s * 0.035, INK)
    ellipse(g, x + side * s * 0.25, y + s * 0.08, s * 0.06, s * 0.04, "rgba(255,110,140,.5)")
  }
  g.strokeStyle = INK
  g.lineWidth = s * 0.028
  g.lineCap = "round"
  g.beginPath()
  g.arc(x, y + s * 0.03, s * 0.06, 0.3, Math.PI - 0.3)
  g.stroke()
}

/** Borde blanco con sombra y relleno encima. */
function dieCut(g: Ctx, s: number, trace: () => void, color: string, border = 0.13) {
  g.lineJoin = "round"
  withShadow(g, () => {
    trace()
    g.strokeStyle = MILK
    g.lineWidth = s * border
    g.stroke()
  }, s / 260)
  trace()
  g.fillStyle = color
  g.fill()
}

const shine = (g: Ctx, x: number, y: number, rx: number, ry: number) =>
  ellipse(g, x, y, rx, ry, "rgba(255,255,255,.68)", -0.6)

const STICKER_ART: Record<Sticker, (g: Ctx, s: number) => void> = {
  corazon(g, s) {
    dieCut(g, s, () => heart(g, 0, 0, s * 0.82), "#FF8FAB")
    shine(g, -s * 0.22, -s * 0.2, s * 0.09, s * 0.05)
    face(g, 0, -s * 0.02, s * 0.9)
  },

  estrella(g, s) {
    const trace = () => {
      g.beginPath()
      for (let i = 0; i < 10; i++) {
        const angle = -Math.PI / 2 + (i * Math.PI) / 5
        const r = (i % 2 ? 0.27 : 0.46) * s
        g.lineTo(Math.cos(angle) * r, Math.sin(angle) * r)
      }
      g.closePath()
    }
    dieCut(g, s, trace, "#FFD257", 0.2)
    g.strokeStyle = "#FFD257" // redondea las puntas
    g.lineWidth = s * 0.09
    trace()
    g.stroke()
    face(g, 0, 0, s * 0.8)
  },

  nube(g, s) {
    const puffs = [[-0.24, 0.08, 0.19], [0, -0.08, 0.25], [0.25, 0.06, 0.2], [0, 0.12, 0.2]]
    const trace = () => {
      g.beginPath()
      for (const [x, y, r] of puffs) {
        g.moveTo((x + r) * s, y * s)
        g.arc(x * s, y * s, r * s, 0, Math.PI * 2)
      }
    }
    dieCut(g, s, trace, "#CFE8FA")
    face(g, 0, s * 0.02, s * 0.85)
  },

  flor(g, s) {
    const trace = () => {
      g.beginPath()
      for (let i = 0; i < 6; i++) {
        const [x, y] = [Math.cos((i * Math.PI) / 3) * s * 0.27, Math.sin((i * Math.PI) / 3) * s * 0.27]
        g.moveTo(x + s * 0.17, y)
        g.arc(x, y, s * 0.17, 0, Math.PI * 2)
      }
    }
    dieCut(g, s, trace, "#D9C9FB", 0.1)
    circle(g, 0, 0, s * 0.2, "#FFD966")
    face(g, 0, -s * 0.01, s * 0.62)
  },

  cereza(g, s) {
    const stems = (color: string, width: number) => {
      g.strokeStyle = color
      g.lineWidth = width
      g.lineCap = "round"
      g.beginPath()
      g.moveTo(-s * 0.18, s * 0.1)
      g.quadraticCurveTo(-s * 0.1, -s * 0.2, s * 0.08, -s * 0.38)
      g.quadraticCurveTo(s * 0.12, -s * 0.1, s * 0.2, s * 0.12)
      g.stroke()
    }
    const trace = () => {
      g.beginPath()
      g.arc(-s * 0.2, s * 0.2, s * 0.19, 0, Math.PI * 2)
      g.moveTo(s * 0.4, s * 0.24)
      g.arc(s * 0.21, s * 0.24, s * 0.19, 0, Math.PI * 2)
    }
    stems(MILK, s * 0.17)
    dieCut(g, s, trace, "#F2597F")
    stems("#6FAF6B", s * 0.04)
    ellipse(g, s * 0.22, -s * 0.34, s * 0.17, s * 0.08, "#8CCB86", -0.35)
    shine(g, -s * 0.27, s * 0.12, s * 0.05, s * 0.03)
    shine(g, s * 0.14, s * 0.16, s * 0.05, s * 0.03)
  },

  fresa(g, s) {
    const trace = () => {
      g.beginPath()
      g.moveTo(0, s * 0.44)
      g.bezierCurveTo(-s * 0.3, s * 0.3, -s * 0.46, -s * 0.02, -s * 0.32, -s * 0.2)
      g.bezierCurveTo(-s * 0.2, -s * 0.32, s * 0.2, -s * 0.32, s * 0.32, -s * 0.2)
      g.bezierCurveTo(s * 0.46, -s * 0.02, s * 0.3, s * 0.3, 0, s * 0.44)
      g.closePath()
    }
    dieCut(g, s, trace, "#FF7391")
    for (const [x, y] of [[-0.2, -0.08], [0, -0.12], [0.2, -0.08], [-0.13, 0.2], [0.13, 0.2], [0, 0.32]])
      ellipse(g, x * s, y * s, s * 0.018, s * 0.03, "#FFE9A8")
    for (let i = -2; i <= 2; i++) ellipse(g, i * s * 0.1, -s * 0.26, s * 0.055, s * 0.13, "#83C77D", i * 0.5)
    face(g, 0, s * 0.06, s * 0.78)
  },

  mono(g, s) {
    const trace = () => {
      g.beginPath()
      for (const side of [-1, 1]) {
        g.moveTo(0, -s * 0.04)
        g.bezierCurveTo(side * s * 0.18, -s * 0.36, side * s * 0.5, -s * 0.36, side * s * 0.47, -s * 0.05)
        g.bezierCurveTo(side * s * 0.5, s * 0.2, side * s * 0.2, s * 0.16, 0, s * 0.02)
        g.moveTo(0, 0)
        for (const [x, y] of [[0.1, 0.4], [0.2, 0.32], [0.31, 0.37], [0.05, 0]]) g.lineTo(side * s * x, s * y)
      }
    }
    dieCut(g, s, trace, "#FF9DB8", 0.12)
    for (const side of [-1, 1]) ellipse(g, side * s * 0.28, -s * 0.09, s * 0.11, s * 0.07, "#F27C9D", side * 0.2)
    roundRect(g, -s * 0.09, -s * 0.13, s * 0.18, s * 0.2, s * 0.07, "#FF86A7")
  },
}

export function drawSticker(g: Ctx, sticker: Sticker, x: number, y: number, size: number, rot = 0) {
  g.save()
  g.translate(x, y)
  g.rotate(rot)
  STICKER_ART[sticker](g, size)
  g.restore()
}
