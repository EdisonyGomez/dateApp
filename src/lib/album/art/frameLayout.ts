/**
 * Medidas de una foto enmarcada. Es la única fuente de verdad: la página plana y la
 * animación 3D usan estos mismos números, así la foto queda exactamente donde cayó.
 *
 * Coordenadas en píxeles de página, desde el centro de la foto, con y hacia abajo.
 */

import type { AlbumPhoto, Frame } from "../types"
import { PASTELS } from "./palette"

interface Rect {
  x: number
  y: number
  w: number
  h: number
}

export interface FrameLayout {
  width: number
  height: number
  picture: Rect
  caption: { x: number; y: number; width: number; size: number } | null
  /** cartelito aparte para el texto, en los marcos sin borde ancho */
  label: Rect | null
  tape: { x: number; y: number; w: number; h: number; rot: number; color: string; striped: boolean } | null
  sticker: { x: number; y: number; size: number; rot: number } | null
  /** color pastel del marco */
  color: string
}

type Box = { w: number; h: number }
type Measure = (ratio: number, captioned: boolean, box: Box) => Pick<FrameLayout, "width" | "height" | "picture" | "caption" | "label">

/** la foto se recorta un poco si es muy alargada */
const RATIO_MIN = 0.8
const RATIO_MAX = 1.3

/** Marco de papel con borde parejo y una franja abajo para escribir. */
const paperFrame =
  (margin: number, bottomEmpty: number, bottomCaptioned = 0.2): Measure =>
  (ratio, captioned, box) => {
    const bottom = captioned ? bottomCaptioned : bottomEmpty
    const inner = 1 - 2 * margin
    const width = Math.min(box.w, box.h / (inner / ratio + margin + bottom))
    const picture = { w: width * inner, h: (width * inner) / ratio }
    const height = picture.h + (margin + bottom) * width
    return {
      width,
      height,
      picture: { ...picture, x: -width / 2 + margin * width, y: -height / 2 + margin * width },
      caption: captioned ? { x: 0, y: height / 2 - (width * bottom) / 2, width: width * 0.84, size: width * 0.082 } : null,
      label: null,
    }
  }

const MEASURES: Record<Frame, Measure> = {
  polaroid: paperFrame(0.055, 0.15),
  estampilla: paperFrame(0.075, 0.075),

  ondas(ratio, captioned, box) {
    const margin = 0.085
    const inner = 1 - 2 * margin
    const hanging = captioned ? 0.13 : 0 // lo que el cartelito sobresale
    const width = Math.min(box.w, box.h / (inner / ratio + 2 * margin + hanging))
    const picture = { w: width * inner, h: (width * inner) / ratio }
    const height = picture.h + (2 * margin + hanging) * width
    const label = { x: -width * 0.39, y: height / 2 - width * 0.18 - width * 0.005, w: width * 0.78, h: width * 0.18 }
    return {
      width,
      height,
      picture: { ...picture, x: -width / 2 + margin * width, y: -height / 2 + margin * width },
      label: captioned ? label : null,
      caption: captioned ? { x: 0, y: label.y + label.h / 2, width: width * 0.7, size: width * 0.075 } : null,
    }
  },

  corazon(_ratio, captioned, box) {
    const tall = captioned ? 1.1 : 0.98
    const width = Math.min(box.w, box.h / tall)
    const height = width * tall
    const label = { x: -width * 0.4, y: height / 2 - width * 0.16, w: width * 0.8, h: width * 0.16 }
    return {
      width,
      height,
      picture: { x: -width * 0.45, y: -height / 2 + width * 0.055, w: width * 0.9, h: width * 0.87 },
      label: captioned ? label : null,
      caption: captioned ? { x: 0, y: label.y + label.h / 2, width: width * 0.72, size: width * 0.07 } : null,
    }
  },
}

/** Número estable por foto: colores e inclinaciones no cambian al editarla. */
const seedOf = (id: string) => [...id].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) % 9973, 7)

export function frameLayout(photo: Pick<AlbumPhoto, "id" | "frame" | "sticker" | "caption" | "width" | "height">, box: Box): FrameLayout {
  const seed = seedOf(photo.id)
  const side = seed % 2 ? -1 : 1
  const captioned = photo.caption !== ""
  const ratio = Math.min(RATIO_MAX, Math.max(RATIO_MIN, photo.width / photo.height))
  const measured = MEASURES[photo.frame](ratio, captioned, box)
  const { width, height } = measured

  return {
    ...measured,
    color: PASTELS[seed % PASTELS.length],
    tape:
      photo.frame === "polaroid"
        ? {
            x: ((seed % 3) - 1) * width * 0.12,
            y: -height / 2,
            w: width * 0.36,
            h: width * 0.1,
            rot: -side * 0.07,
            color: PASTELS[(seed + 2) % PASTELS.length],
            striped: seed % 4 < 2,
          }
        : null,
    sticker: photo.sticker
      ? {
          x: side * width * 0.42,
          y: photo.frame === "corazon" ? -height * 0.34 : height * (captioned ? 0.2 : 0.36),
          size: width * 0.27,
          rot: side * 0.16,
        }
      : null,
  }
}
