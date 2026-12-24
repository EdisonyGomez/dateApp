/**
 * Reparto de las fotos en páginas. Es determinista: con las mismas fotos salen
 * siempre las mismas páginas, así los dos ven el mismo álbum sin guardar nada más.
 */

import type { AlbumPhoto } from "./types"

export type Page =
  | { kind: "title" }
  | { kind: "photos"; photos: AlbumPhoto[] }
  | { kind: "next"; first: boolean } // el hueco "Aquí va la próxima"
  | { kind: "end" }

/** cuántas fotos lleva cada página, en ciclo */
const RHYTHM = [1, 2, 1, 3, 2]

const inOrder = (a: AlbumPhoto, b: AlbumPhoto) =>
  a.takenOn.localeCompare(b.takenOn) || a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id)

export function buildPages(photos: AlbumPhoto[]): Page[] {
  const sorted = [...photos].sort(inOrder)
  const pages: Page[] = [{ kind: "title" }]
  for (let i = 0, turn = 0; i < sorted.length; turn++) {
    const size = RHYTHM[turn % RHYTHM.length]
    pages.push({ kind: "photos", photos: sorted.slice(i, i + size) })
    i += size
  }
  pages.push({ kind: "next", first: photos.length === 0 })
  // una hoja tiene dos caras: el total siempre es par
  if (pages.length % 2) pages.push({ kind: "end" })
  return pages
}

/* ───────── lugares de la página ───────── */

/** Lienzo de una página, en píxeles. */
export const PAGE_WIDTH = 900
export const PAGE_HEIGHT = 1200

/** Centro, tamaño máximo y giro del lugar que ocupa una foto. */
export interface Slot {
  x: number
  y: number
  w: number
  h: number
  rot: number
}

const SLOTS: Record<number, Slot[]> = {
  1: [{ x: 450, y: 590, w: 720, h: 940, rot: -0.035 }],
  2: [
    { x: 385, y: 320, w: 620, h: 575, rot: -0.05 },
    { x: 520, y: 880, w: 620, h: 575, rot: 0.045 },
  ],
  3: [
    { x: 450, y: 325, w: 640, h: 540, rot: 0.025 },
    { x: 245, y: 885, w: 390, h: 500, rot: -0.06 },
    { x: 655, y: 905, w: 390, h: 500, rot: 0.055 },
  ],
}

export const slotsFor = (photoCount: number): Slot[] => SLOTS[photoCount] ?? []

/** Lugar de una foto dentro de su página. */
export function placeOf(page: Page | undefined, photoId: string): { photo: AlbumPhoto; slot: Slot } | null {
  if (page?.kind !== "photos") return null
  const index = page.photos.findIndex((photo) => photo.id === photoId)
  return index < 0 ? null : { photo: page.photos[index], slot: slotsFor(page.photos.length)[index] }
}

/** El dedo cae sobre la foto y no sobre el aire de su lugar. */
const TOUCH_AREA = 0.47

/** Foto bajo el punto (u, v) de la página, con (0, 0) arriba a la izquierda. */
export function photoAt(page: Page, u: number, v: number): AlbumPhoto | null {
  if (page.kind !== "photos") return null
  const x = u * PAGE_WIDTH
  const y = v * PAGE_HEIGHT
  const slots = slotsFor(page.photos.length)
  const touched = page.photos.filter((_, i) => {
    const slot = slots[i]
    return Math.abs(x - slot.x) < slot.w * TOUCH_AREA && Math.abs(y - slot.y) < slot.h * TOUCH_AREA
  })
  return touched.pop() ?? null // gana la que está encima
}

/* ───────── estreno de fotos ───────── */

export interface PastingStop {
  page: number
  photoIds: string[]
}

/** Recorrido para ver pegarse esas fotos: qué página abrir y cuáles van en ella. */
export function planPasting(pages: Page[], photoIds: string[]): PastingStop[] {
  const fresh = new Set(photoIds)
  return pages.flatMap((page, index) => {
    if (page.kind !== "photos") return []
    const ids = page.photos.filter((photo) => fresh.has(photo.id)).map((photo) => photo.id)
    return ids.length ? [{ page: index, photoIds: ids }] : []
  })
}
