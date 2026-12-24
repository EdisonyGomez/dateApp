/** Dibujo de las páginas y de la tapa. Un tipo de página nuevo es una entrada más en PAGE_ART. */

import { PAGE_HEIGHT, PAGE_WIDTH, slotsFor, type Page } from "../pages"
import type { AlbumPhoto } from "../types"
import { drawFramedPhoto } from "./frames"
import { drawCouple } from "./mascots"
import { blend, CHERRY, DISPLAY_FONT, MILK, type CoverStyle } from "./palette"
import { circle, contextOf, cover, createCanvas, fitText, heart, roundRect, scalloped, stitched, withShadow, type Ctx, type Picture } from "./shapes"
import { drawSticker } from "./stickers"

export interface PageContext {
  title: string
  /** "8 fotos, desde febrero de 2026" */
  subtitle: string
  imageOf: (photo: AlbumPhoto) => Picture | undefined
  /** lo que dice el hueco de la próxima foto */
  invite(isFirst: boolean): string
  /** fotos que todavía no se dibujan porque se están pegando */
  hidden?: ReadonlySet<string>
}

/* ───────── papel ───────── */

type Pattern = (g: Ctx, w: number, h: number, color: string) => void

const checks: Pattern = (g, w, h) => {
  const size = 50
  g.globalAlpha = 0.5
  for (let x = 0; x < w; x += 2 * size) g.fillRect(x, 0, size, h)
  for (let y = 0; y < h; y += 2 * size) g.fillRect(0, y, w, size)
  g.globalAlpha = 1
}
const dots: Pattern = (g, w, h, color) => {
  for (let row = 0; row * 50 + 25 < h; row++) for (let x = row % 2 ? 25 : 58; x < w; x += 66) circle(g, x, row * 50 + 25, 9, color)
}
const notebook: Pattern = (g, w, h) => {
  for (let x = 30; x < w; x += 42) g.fillRect(x, 0, 2, h)
  for (let y = 30; y < h; y += 42) g.fillRect(0, y, w, 2)
}
const stripes: Pattern = (g, w, h) => {
  for (let x = 0; x < w; x += 60) g.fillRect(x, 0, 24, h)
}

const PAPERS: { base: string; ink: string; pattern: Pattern }[] = [
  { base: "#FFF1F5", ink: "#FFD3DF", pattern: checks },
  { base: "#FFF9E6", ink: "#FFE7A6", pattern: dots },
  { base: "#F6F2FF", ink: "#E0D5FA", pattern: notebook },
  { base: "#F1FAED", ink: "#CFEAC6", pattern: checks },
  { base: "#EFF8FE", ink: "#CBE6F8", pattern: stripes },
]

function drawPaper(g: Ctx, index: number) {
  // las dos páginas enfrentadas comparten papel
  const { base, ink, pattern } = PAPERS[Math.ceil(index / 2) % PAPERS.length]
  g.fillStyle = base
  g.fillRect(0, 0, PAGE_WIDTH, PAGE_HEIGHT)
  g.fillStyle = ink
  pattern(g, PAGE_WIDTH, PAGE_HEIGHT, ink)
}

/* ───────── páginas ───────── */

const PAGE_ART: { [K in Page["kind"]]: (g: Ctx, page: Extract<Page, { kind: K }>, context: PageContext) => void } = {
  title(g, _page, { title, subtitle }) {
    withShadow(g, () => scalloped(g, 130, 200, 640, 800, 32, MILK))
    stitched(g, [18, 14], 5, "#FFC4D3", () => roundRect(g, 150, 220, 600, 760, 26))
    drawCouple(g, 450, 620, 210)
    fitText(g, title, 450, 730, { width: 520, size: 120, font: (size) => `400 ${size}px ${DISPLAY_FONT}`, color: CHERRY })
    fitText(g, subtitle, 450, 880, { width: 500, size: 40 })
  },

  photos(g, { photos }, { imageOf, hidden }) {
    const slots = slotsFor(photos.length)
    photos.forEach((photo, i) => {
      if (!hidden?.has(photo.id)) drawFramedPhoto(g, photo, imageOf(photo), slots[i])
    })
  },

  next(g, { first }, { invite }) {
    stitched(g, [24, 18], 6, "#D98AA5", () => roundRect(g, 170, 270, 560, 620, 40, "rgba(255,253,250,.75)"))
    drawSticker(g, "corazon", 450, 500, 210, -0.08)
    fitText(g, invite(first), 450, 730, { width: 460, size: 58 })
  },

  end(g) {
    drawCouple(g, 450, 720, 260)
  },
}

export function drawPage(g: Ctx, page: Page, index: number, context: PageContext) {
  drawPaper(g, index)
  // TypeScript no relaciona la clave con su página, pero el tipo de PAGE_ART sí lo garantiza
  ;(PAGE_ART[page.kind] as (g: Ctx, page: Page, context: PageContext) => void)(g, page, context)
}

/** Cambia solo cuando la página se vería distinta: evita volver a pintarla sin motivo. */
export function fingerprint(page: Page, { title, subtitle, invite, imageOf, hidden }: PageContext): string {
  if (page.kind === "title") return JSON.stringify([title, subtitle])
  if (page.kind === "next") return JSON.stringify(["next", invite(page.first)])
  if (page.kind !== "photos") return JSON.stringify(page)
  return JSON.stringify(
    page.photos.map((photo) => [photo.id, photo.caption, photo.frame, photo.sticker, !!imageOf(photo), !!hidden?.has(photo.id)]),
  )
}

/* ───────── tapa ───────── */

export interface CoverDesign {
  style: CoverStyle
  title: string
  /** foto de la ventana; sin ella salen los muñequitos */
  image: Picture | undefined
}

/** proporción de la tapa: 1,64 × 2,2 */
const COVER_WIDTH = 984
const COVER_HEIGHT = 1320

/** La tela de la tapa con el nombre bordado. */
export function coverCanvas({ style, title }: CoverDesign): HTMLCanvasElement {
  const [w, h] = [COVER_WIDTH, COVER_HEIGHT]
  const canvas = createCanvas(w, h)
  const g = contextOf(canvas)
  g.fillStyle = style.base
  g.fillRect(0, 0, w, h)
  const dot = blend(style.base, "#FFFFFF", 0.42)
  for (let row = 0; row * 62 + 34 < h; row++) for (let x = row % 2 ? 40 : 76; x < w; x += 72) circle(g, x, row * 62 + 34, 6, dot)
  stitched(g, [22, 20], 7, MILK, () => roundRect(g, 52, 52, w - 104, h - 104, 58))
  drawCoverTitle(g, title, w / 2, h * 0.815, w - 210, style.lettering)
  return canvas
}

function drawCoverTitle(g: Ctx, title: string, x: number, y: number, width: number, color: string) {
  const font = (size: number) => `400 ${size}px ${DISPLAY_FONT}`
  g.font = font(190)
  const size = Math.max(60, Math.min(190, (190 * width) / g.measureText(title).width))
  g.font = font(size)
  g.textAlign = "center"
  g.textBaseline = "middle"
  g.lineJoin = "round"
  g.strokeStyle = MILK
  g.lineWidth = size * 0.2
  g.strokeText(title, x, y)
  g.fillStyle = color
  g.fillText(title, x, y)
}

/** Lo que se ve por la ventana de corazón: la foto elegida, o los muñequitos. */
export function windowCanvas(image: Picture | undefined): HTMLCanvasElement {
  const size = 700
  const canvas = createCanvas(size, size)
  const g = contextOf(canvas)
  if (image) {
    cover(g, image, 0, 0, size, size)
    return canvas
  }
  g.fillStyle = "#FFE3EC"
  g.fillRect(0, 0, size, size)
  g.fillStyle = "#FFD3E0"
  for (let i = 0; i < 9; i++) g.fillRect((i * size) / 8, 0, size / 16, size)
  drawCouple(g, size / 2, size * 0.74, size * 0.42)
  return canvas
}

/** Forro interior de la tapa, con corazones; se repite como mosaico. */
export function liningCanvas(base: string): HTMLCanvasElement {
  const canvas = createCanvas(256, 256)
  const g = contextOf(canvas)
  g.fillStyle = blend(base, "#FFFFFF", 0.5)
  g.fillRect(0, 0, 256, 256)
  const color = blend(base, "#FFFFFF", 0.05)
  for (const at of [64, 192]) heart(g, at, at, 50, color)
  return canvas
}

/** La tapa completa en plano, para cuando no hay 3D. */
export function flatCoverCanvas(design: CoverDesign): HTMLCanvasElement {
  const canvas = coverCanvas(design)
  const g = contextOf(canvas)
  const [x, y, size] = [COVER_WIDTH / 2, COVER_HEIGHT * 0.32, 640]
  const trace = () => heart(g, x, y, size)
  withShadow(g, () => heart(g, x, y, size, design.style.heart))
  g.save()
  trace()
  g.clip()
  g.drawImage(windowCanvas(design.image), x - size / 2, y - size / 2, size, size)
  g.restore()
  trace()
  g.strokeStyle = design.style.heart
  g.lineWidth = 56
  g.lineJoin = "round"
  g.stroke()
  drawSticker(g, "mono", x, y + size * 0.47, 300, -0.05)
  return canvas
}
