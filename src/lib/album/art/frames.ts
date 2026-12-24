/** Dibujo de una foto enmarcada, por capas: el papel con la foto, la cinta y el sticker. */

import type { AlbumPhoto, Frame } from "../types"
import type { Slot } from "../pages"
import { frameLayout, type FrameLayout } from "./frameLayout"
import { MILK } from "./palette"
import { circle, contextOf, cover, createCanvas, fitText, heart, roundRect, scalloped, washiTape, withShadow, type Ctx, type Picture } from "./shapes"
import { drawSticker } from "./stickers"

type Shade = typeof withShadow
/** sin sombra pintada: en 3D la sombra es de verdad */
export const noShade: Shade = (_g, draw) => draw()

/** Pinta el marco y la imagen; el centro de la foto es el origen. */
type FrameArt = (g: Ctx, layout: FrameLayout, image: Picture | undefined, shade: Shade) => void

const picture = (g: Ctx, { picture: p }: FrameLayout, image: Picture | undefined, trace: () => void) => {
  g.save()
  trace()
  g.clip()
  cover(g, image, p.x, p.y, p.w, p.h)
  g.restore()
}

const FRAME_ART: Record<Frame, FrameArt> = {
  polaroid(g, layout, image, shade) {
    const { width: w, height: h, picture: p } = layout
    shade(g, () => roundRect(g, -w / 2, -h / 2, w, h, w * 0.025, MILK))
    picture(g, layout, image, () => roundRect(g, p.x, p.y, p.w, p.h, w * 0.012))
  },

  estampilla(g, layout, image, shade) {
    const { width: w, height: h, picture: p } = layout
    const stamp = perforatedPaper(w, h)
    shade(g, () => g.drawImage(stamp, -w / 2, -h / 2))
    cover(g, image, p.x, p.y, p.w, p.h)
    g.strokeStyle = layout.color
    g.lineWidth = w * 0.012
    g.strokeRect(p.x, p.y, p.w, p.h)
  },

  ondas(g, layout, image, shade) {
    const { width: w, picture: p } = layout
    const [r, margin] = [w * 0.045, p.x + w / 2]
    const outer = p.h + 2 * margin
    shade(g, () => scalloped(g, -w / 2 + r, p.y - margin + r, w - 2 * r, outer - 2 * r, r, layout.color))
    const trace = () => roundRect(g, p.x, p.y, p.w, p.h, w * 0.035)
    trace()
    g.strokeStyle = MILK
    g.lineWidth = w * 0.022
    g.stroke()
    picture(g, layout, image, trace)
  },

  corazon(g, layout, image, shade) {
    const { width: w, picture: p } = layout
    const trace = () => heart(g, 0, p.y + w * 0.42, w * 0.9)
    const outline = (color: string, thickness: number) => {
      trace()
      g.strokeStyle = color
      g.lineWidth = thickness
      g.stroke()
    }
    g.lineJoin = "round"
    shade(g, () => outline(layout.color, w * 0.1))
    outline(MILK, w * 0.05)
    picture(g, layout, image, trace)
  },
}

/** Papel con el borde de agujeritos de una estampilla. */
function perforatedPaper(w: number, h: number): HTMLCanvasElement {
  const canvas = createCanvas(w, h)
  const g = contextOf(canvas)
  g.fillStyle = MILK
  g.fillRect(0, 0, w, h)
  g.globalCompositeOperation = "destination-out"
  const r = w * 0.02
  const [across, down] = [Math.round(w / (r * 3.4)), Math.round(h / (r * 3.4))]
  for (let i = 0; i <= across; i++) for (const y of [0, h]) circle(g, (i * w) / across, y, r, "#000")
  for (let i = 0; i <= down; i++) for (const x of [0, w]) circle(g, x, (i * h) / down, r, "#000")
  return canvas
}

type PhotoArt = Pick<AlbumPhoto, "id" | "frame" | "sticker" | "caption" | "width" | "height">

export function drawPrint(g: Ctx, photo: PhotoArt, layout: FrameLayout, image: Picture | undefined, shade: Shade = withShadow) {
  g.save()
  FRAME_ART[photo.frame](g, layout, image, shade)
  const { label, caption } = layout
  if (label) shade(g, () => roundRect(g, label.x, label.y, label.w, label.h, label.h * 0.28, MILK), 0.5)
  if (caption) fitText(g, photo.caption, caption.x, caption.y, caption)
  g.restore()
}

export function drawTape(g: Ctx, { tape }: FrameLayout) {
  if (!tape) return
  g.save()
  g.translate(tape.x, tape.y)
  g.rotate(tape.rot)
  washiTape(g, tape.w, tape.h, tape.color, tape.striped)
  g.restore()
}

export function drawPhotoSticker(g: Ctx, photo: PhotoArt, { sticker }: FrameLayout) {
  if (sticker && photo.sticker) drawSticker(g, photo.sticker, sticker.x, sticker.y, sticker.size, sticker.rot)
}

/** La foto completa, ya pegada en su lugar. */
export function drawFramedPhoto(g: Ctx, photo: PhotoArt, image: Picture | undefined, slot: Slot) {
  const layout = frameLayout(photo, slot)
  g.save()
  g.translate(slot.x, slot.y)
  g.rotate(slot.rot)
  drawPrint(g, photo, layout, image)
  drawTape(g, layout)
  drawPhotoSticker(g, photo, layout)
  g.restore()
}
