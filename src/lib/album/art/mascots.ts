/** El osito y la conejita que acompañan al álbum. */

import { ellipse, circle, type Ctx } from "./shapes"
import { drawSticker } from "./stickers"

export type Mascot = "bear" | "bunny"

/** también los usa la patita 3D que pega las fotos */
export const FUR: Record<Mascot, { coat: string; limbs: string; muzzle: string; pads: string }> = {
  bear: { coat: "#D8A884", limbs: "#C48F6B", muzzle: "#F4DCCB", pads: "#F2C6AE" },
  bunny: { coat: "#FFF5EF", limbs: "#F3DCD6", muzzle: "#FFFFFF", pads: "#FFC2D0" },
}

const BOTH = [-1, 1]

const EARS: Record<Mascot, (g: Ctx, x: number, y: number, s: number) => void> = {
  bear(g, x, y, s) {
    for (const side of BOTH) {
      circle(g, x + side * s * 0.27, y - s * 0.27, s * 0.13, FUR.bear.coat)
      circle(g, x + side * s * 0.27, y - s * 0.27, s * 0.07, FUR.bear.pads)
    }
  },
  bunny(g, x, y, s) {
    for (const side of BOTH) {
      ellipse(g, x + side * s * 0.16, y - s * 0.48, s * 0.1, s * 0.27, FUR.bunny.coat, side * 0.16)
      ellipse(g, x + side * s * 0.16, y - s * 0.47, s * 0.05, s * 0.18, FUR.bunny.pads, side * 0.16)
    }
  },
}

/** `y` es el piso; `s`, el tamaño. */
function drawMascot(g: Ctx, mascot: Mascot, x: number, y: number, s: number) {
  const { coat, limbs, muzzle } = FUR[mascot]
  const head = y - s * 0.78
  EARS[mascot](g, x, head, s)
  ellipse(g, x, y - s * 0.24, s * 0.3, s * 0.28, coat)
  for (const side of BOTH) {
    ellipse(g, x + side * s * 0.15, y - s * 0.01, s * 0.11, s * 0.07, coat)
    ellipse(g, x + side * s * 0.29, y - s * 0.27, s * 0.07, s * 0.14, limbs, -side * 0.5)
  }
  ellipse(g, x, head, s * 0.39, s * 0.34, coat)
  ellipse(g, x, head + s * 0.09, s * 0.13, s * 0.09, muzzle)
  for (const side of BOTH) {
    circle(g, x + side * s * 0.15, head, s * 0.04, "#4A2B3F")
    circle(g, x + side * s * 0.15 + s * 0.012, head - s * 0.014, s * 0.013, "#FFFFFF")
    ellipse(g, x + side * s * 0.25, head + s * 0.1, s * 0.065, s * 0.04, "rgba(255,120,145,.55)")
  }
  ellipse(g, x, head + s * 0.06, s * 0.035, s * 0.025, "#7A4A5A")
  g.strokeStyle = "#7A4A5A"
  g.lineWidth = s * 0.018
  g.lineCap = "round"
  for (const side of BOTH) {
    g.beginPath()
    g.arc(x + side * s * 0.03, head + s * 0.09, s * 0.03, side < 0 ? 0.2 : 0.5, side < 0 ? 2.6 : 2.9)
    g.stroke()
  }
}

export function drawCouple(g: Ctx, x: number, y: number, s: number) {
  drawMascot(g, "bear", x - s * 0.36, y, s)
  drawMascot(g, "bunny", x + s * 0.36, y, s * 0.98)
  drawSticker(g, "mono", x + s * 0.56, y - s * 1.04, s * 0.3, 0.2)
}
