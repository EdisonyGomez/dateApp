/** Qué lleva cada página del libro de una carta. Quien mide lo que cabe es la pantalla. */

export interface TextPage {
  text: string
  /** desde qué letra de la carta empieza */
  at: number
}

export interface BookPhoto {
  src: string
  width: number
  height: number
  /** escrita a mano: va a hoja completa, sin marco */
  drawn: boolean
}

/** `at` es un lugar que solo crece: sirve para volver a la misma parte si el libro cambia de tamaño. */
export type Page = { at: number } & (
  | { kind: "title" }
  | { kind: "text"; text: string; opens: boolean }
  | { kind: "photo"; photo: number; slice: number; slices: number }
  | { kind: "end" }
)

interface Segmenter {
  segment(text: string): Iterable<{ segment: string }>
}
const { Segmenter } = Intl as { Segmenter?: new () => Segmenter }
const segmenter = Segmenter ? new Segmenter() : null
/** letras como las ve la gente: un emoji compuesto es una sola */
const lettersOf = (text: string): string[] =>
  segmenter ? Array.from(segmenter.segment(text), ({ segment }) => segment) : Array.from(text)

/** El mayor de los candidatos que cabe, o -1. Si uno cabe, caben todos los anteriores. */
function lastThatFits(count: number, fits: (index: number) => boolean): number {
  let low = -1
  let high = count - 1
  while (low < high) {
    const middle = Math.ceil((low + high) / 2)
    if (fits(middle)) low = middle
    else high = middle - 1
  }
  return low
}

export function paginate(text: string, fits: (chunk: string, page: number) => boolean): TextPage[] {
  const pages: TextPage[] = []
  let at = text.search(/\S/)
  while (at >= 0) {
    const rest = text.slice(at)
    const wordEnds = Array.from(rest.matchAll(/\S+/g), ({ 0: word, index }) => index + word.length)
    const last = lastThatFits(wordEnds.length, (i) => fits(rest.slice(0, wordEnds[i]), pages.length))
    const chunk = last >= 0 ? rest.slice(0, wordEnds[last]) : startOfWord(rest.slice(0, wordEnds[0]), pages.length, fits)
    pages.push({ text: chunk, at })
    const next = rest.slice(chunk.length).search(/\S/)
    at = next < 0 ? -1 : at + chunk.length + next
  }
  return pages
}

/** Una palabra que no cabe ni sola en la hoja: lo que entre, y siempre algo para poder avanzar. */
function startOfWord(word: string, page: number, fits: (chunk: string, page: number) => boolean): string {
  const letters = lettersOf(word)
  const upTo = (index: number) => letters.slice(0, index + 1).join("")
  return upTo(Math.max(0, lastThatFits(letters.length, (i) => fits(upTo(i), page))))
}

/** La letra capital solo luce con varios renglones al lado. */
const WORTH_A_CAPITAL = 110
export const opensWithCapital = (text: string, isFirst: boolean): boolean => isFirst && text.length >= WORTH_A_CAPITAL

const DRAWN_SHEET = 1.3

/** Lo escrito a mano se guarda como una imagen con todas las hojas, una debajo de otra. */
export function slicesOf(width: number, height: number): number {
  const sheets = height / width / DRAWN_SHEET
  return sheets > 1.5 ? Math.round(sheets) : 1
}

const PHOTOS_START = 1e9
const MOST_SLICES = 1e3
export const photoPlace = (photo: number, slice = 0): number => PHOTOS_START + photo * MOST_SLICES + slice

export function bookOf(text: TextPage[], photos: Pick<BookPhoto, "width" | "height">[]): Page[] {
  return [
    { kind: "title", at: -1 },
    ...text.map((page, i): Page => ({ kind: "text", ...page, opens: i === 0 })),
    ...photos.flatMap(({ width, height }, photo) => {
      const slices = slicesOf(width, height)
      return Array.from({ length: slices }, (_, slice): Page => ({ kind: "photo", photo, slice, slices, at: photoPlace(photo, slice) }))
    }),
    { kind: "end", at: Infinity },
  ]
}
