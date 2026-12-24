/**
 * Prepara una foto para pegarla: cada papelito en su propio lienzo y la animación ya
 * calculada para su lugar. La vista 3D y la plana solo tienen que moverlos.
 */

import { drawPhotoSticker, drawPrint, drawTape, noShade } from "../art/frames"
import { frameLayout } from "../art/frameLayout"
import { contextOf, createCanvas, type Ctx, type Picture } from "../art/shapes"
import { PAGE } from "../framing"
import { isLeftPage } from "../navigation"
import { PAGE_HEIGHT, PAGE_WIDTH, type Slot } from "../pages"
import { pastingAnimation, type PastingAnimation } from "../pasting"
import type { AlbumPhoto } from "../types"

/** unidades de escena por píxel de página */
export const UNIT = PAGE.width / PAGE_WIDTH

export interface Layer {
  canvas: HTMLCanvasElement
  /** en píxeles de página */
  width: number
  height: number
}

export interface PastingLayers {
  print: Layer
  /** solo la sombra que deja en el papel cuando ya está pegada */
  shadow: Layer
  tape: Layer | null
  sticker: Layer | null
  /** mano con la que se pega, y mitad del álbum en la que cae */
  side: 1 | -1
  /** centro del lugar, en unidades de escena desde el centro de la página */
  at: { x: number; y: number }
  /** giro del lugar, en sentido horario */
  rot: number
  animation: PastingAnimation
}

interface Setup {
  photo: AlbumPhoto
  image: Picture | undefined
  slot: Slot
  page: number
  sharpness: number
}

export function pastingLayers({ photo, image, slot, page, sharpness }: Setup): PastingLayers {
  const layout = frameLayout(photo, slot)
  const side = isLeftPage(page) ? -1 : 1
  const at = { x: (slot.x - PAGE_WIDTH / 2) * UNIT, y: (PAGE_HEIGHT / 2 - slot.y) * UNIT }

  const layer = (width: number, height: number, paint: (g: Ctx) => void): Layer => {
    const canvas = createCanvas(width * sharpness, height * sharpness)
    const g = contextOf(canvas)
    g.setTransform(sharpness, 0, 0, sharpness, canvas.width / 2, canvas.height / 2)
    paint(g)
    return { canvas, width, height }
  }
  const sheet = (margin: number, paint: (g: Ctx) => void) => layer(layout.width + 2 * margin, layout.height + 2 * margin, paint)
  /** la cinta y el sticker van centrados en su propio papelito */
  const piece = (spot: { x: number; y: number } | null, size: number, paint: (g: Ctx) => void) =>
    spot &&
    layer(size, size, (g) => {
      g.translate(-spot.x, -spot.y)
      paint(g)
    })

  const spotOf = (point: { x: number; y: number } | null) => {
    if (!point) return null
    const [cos, sin] = [Math.cos(slot.rot), Math.sin(slot.rot)]
    return { x: (point.x * cos - point.y * sin) * UNIT, y: -(point.x * sin + point.y * cos) * UNIT }
  }

  return {
    print: sheet(4, (g) => drawPrint(g, photo, layout, image, noShade)),
    shadow: sheet(44, (g) => {
      drawPrint(g, photo, layout, undefined)
      g.globalCompositeOperation = "destination-out" // recorta la silueta y queda solo la sombra
      drawPrint(g, photo, layout, undefined, noShade)
    }),
    tape: piece(layout.tape, (layout.tape?.w ?? 0) * 1.2, (g) => drawTape(g, layout)),
    sticker: piece(layout.sticker, (layout.sticker?.size ?? 0) * 1.35, (g) => drawPhotoSticker(g, photo, layout)),
    side,
    at,
    rot: slot.rot,
    animation: pastingAnimation({
      at,
      size: { width: layout.width * UNIT, height: layout.height * UNIT },
      hand: side,
      tape: spotOf(layout.tape),
      sticker: spotOf(layout.sticker),
    }),
  }
}
