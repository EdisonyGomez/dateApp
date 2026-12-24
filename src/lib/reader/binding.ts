/**
 * Cómo se reparten las páginas en hojas. El libro cerrado es la vista 0; la hoja
 * `i` es la que se da vuelta para pasar de la vista `i` a la `i + 1`.
 */

export type PerView = 1 | 2
/** una página del libro, o lo que hay cuando no es una página */
export type Side = number | "cover" | "endpaper" | "blank" | null

export interface View {
  left: Side
  right: Side
}

export function lookAt(spread: number, count: number, perView: PerView): View {
  if (spread === 0) return { left: null, right: "cover" }
  const first = spread === 1
  if (perView === 1) return { left: first ? "endpaper" : "blank", right: spread - 1 }
  const right = spread * 2 - 2
  return { left: first ? "endpaper" : right - 1, right: right < count ? right : "endpaper" }
}

export const lastSpread = (count: number, perView: PerView): number => (perView === 1 ? count : Math.floor(count / 2) + 1)

/** Las páginas que se leen en esa vista. */
export function shownPages(spread: number, count: number, perView: PerView): number[] {
  const { left, right } = lookAt(spread, count, perView)
  return [left, right].filter((side): side is number => typeof side === "number")
}

/** La vista donde está ese lugar de la carta (ver `at` en pages.ts). */
export function spreadWith(place: number, places: number[], perView: PerView): number {
  const page = Math.max(0, places.filter((start) => start <= place).length - 1)
  return perView === 1 ? page + 1 : Math.floor((page + 1) / 2) + 1
}

/* ───────── tamaño ───────── */

export interface BookSize {
  perView: PerView
  /** ancho y alto de una página */
  page: number
  tall: number
}

/** lo que sobresalen las tapas y la cinta */
const AROUND = { single: 36, double: 56 }
const aboveAndBelow = (height: number) => Math.min(52, Math.max(24, height * 0.075))
const WIDEST = 560
const SHAPE = { squat: 1.2, slim: 1.45 }

export function bookSize(width: number, height: number): BookSize {
  const perView: PerView = width >= 640 && width > height * 1.15 ? 2 : 1
  const free = perView === 2 ? (width - AROUND.double) / 2 : width - AROUND.single
  const roomy = height - aboveAndBelow(height)
  const page = Math.floor(Math.max(120, Math.min(free, WIDEST, roomy / SHAPE.squat)))
  return { perView, page, tall: Math.floor(Math.min(roomy, page * SHAPE.slim)) }
}
