/**
 * Por dónde va abierto el álbum. No sabe nada de 3D ni de React: las dos vistas
 * (3D y plana) dibujan esta misma posición.
 *
 * La página 0 queda a la derecha al abrir la tapa; después, cada hoja muestra una
 * página impar a la izquierda y la par siguiente a la derecha.
 */

import type { Language } from "@/lib/i18n"
import { albumWords } from "./texts"

export interface BookPosition {
  open: boolean
  /** página que se está mirando; a dos páginas, una de las dos visibles */
  page: number
}

export interface BookShape {
  pages: number
  /** true = se ven dos páginas a la vez */
  spread: boolean
}

export const CLOSED: BookPosition = { open: false, page: 0 }

/** Hojas ya pasadas hacia la izquierda para que se vea esa página. */
export const leavesTurned = (page: number) => Math.ceil(page / 2)

export const isLeftPage = (page: number) => page % 2 === 1

export const openAt = (page: number, { pages }: BookShape): BookPosition => ({
  open: true,
  page: Math.max(0, Math.min(page, pages - 1)),
})

export function visiblePages({ open, page }: BookPosition, { pages, spread }: BookShape): number[] {
  if (!open) return []
  if (!spread) return [page]
  const right = 2 * leavesTurned(page)
  return [right - 1, right].filter((p) => p >= 0 && p < pages)
}

export function canGoNext(position: BookPosition, book: BookShape): boolean {
  if (!position.open) return true
  const seen = visiblePages(position, book)
  return seen[seen.length - 1] < book.pages - 1
}

export function next(position: BookPosition, book: BookShape): BookPosition {
  if (!position.open) return openAt(0, book)
  if (!canGoNext(position, book)) return position
  const seen = visiblePages(position, book)
  return openAt(seen[seen.length - 1] + 1, book)
}

export function previous(position: BookPosition, book: BookShape): BookPosition {
  const [first] = visiblePages(position, book)
  return first ? openAt(first - 1, book) : CLOSED
}

export function positionLabel(position: BookPosition, book: BookShape, language: Language): string {
  const { closed, position: at } = albumWords[language]
  const seen = visiblePages(position, book).map((page) => page + 1)
  return seen.length === 0 ? closed : at(seen, book.pages)
}
