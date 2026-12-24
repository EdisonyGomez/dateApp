import { NO_FILTERS, type LetterFilters } from "@/lib/diary/letters"

export const PAGE_SIZE = 6

/** Con qué se llega al diario: cada llegada tiene su escena. */
export type Entrance =
  | { kind: "visit" }
  | { kind: "back" }
  | { kind: "letter"; isPrivate: boolean }
  /** se estrena avatar */
  | { kind: "avatar" }

/** Cómo se están viendo las cartas; se conserva al ir a otra pantalla y volver. */
export interface Browsing {
  filters: LetterFilters
  mode: "thread" | "duet"
  shown: number
}
export const FRESH_BROWSING: Browsing = { filters: NO_FILTERS, mode: "thread", shown: PAGE_SIZE }
