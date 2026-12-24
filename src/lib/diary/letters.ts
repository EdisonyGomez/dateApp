/** Las cartas del diario: buscar, agrupar y resumir. Sin red ni pantalla. */

import { addDays, daysBetween, formatKey } from "@/lib/date"
import { LOCALES, type Language } from "@/lib/i18n"
import type { DiaryEntry } from "@/types"
import { letterTexts } from "./texts"

export type Letter = Omit<DiaryEntry, "createdAt" | "updatedAt"> & {
  /** falta mientras la carta se está guardando */
  created_at?: string
}

/** Lo que se guarda como texto cuando la carta es un dibujo. */
export const HANDWRITING = "[HANDWRITING]"
export const isHandwritten = ({ content }: Pick<Letter, "content">): boolean => content === HANDWRITING

/** Lo que se guarda cuando la carta no tiene título: es una marca, en pantalla va traducida. */
export const UNTITLED = "Sin título"
export const titleOf = ({ title }: Pick<Letter, "title">, language: Language): string =>
  title === UNTITLED ? letterTexts[language].untitled : title

/* ───────── buscar ───────── */

export interface LetterFilters {
  text: string
  /** "" = cualquiera */
  mood: string
  /** YYYY-MM-DD; "" = cualquiera */
  day: string
}
export const NO_FILTERS: LetterFilters = { text: "", mood: "", day: "" }

export const hasFilters = ({ text, mood, day }: LetterFilters): boolean => !!(text.trim() || mood || day)

const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()

export function filterLetters<L extends Letter>(letters: L[], { text, mood, day }: LetterFilters): L[] {
  const wanted = plain(text.trim())
  return letters.filter((letter) => {
    if (mood && letter.mood !== mood) return false
    if (day && letter.date !== day) return false
    return !wanted || plain(isHandwritten(letter) ? letter.title : `${letter.title} ${letter.content}`).includes(wanted)
  })
}

/* ───────── ordenar ───────── */

const newestFirst = (a: Letter, b: Letter) => {
  if (a.date !== b.date) return a.date < b.date ? 1 : -1
  const [first, second] = [a, b].map(({ created_at }) => (created_at ? Date.parse(created_at) : Infinity))
  return first === second ? 0 : second - first
}

export const sortLetters = <L extends Letter>(letters: L[]): L[] => [...letters].sort(newestFirst)

export function groupByDay<L extends Letter>(letters: L[]): { day: string; letters: L[] }[] {
  const days = new Map<string, L[]>()
  for (const letter of sortLetters(letters)) days.set(letter.date, [...(days.get(letter.date) ?? []), letter])
  return [...days].map(([day, sameDay]) => ({ day, letters: sameDay }))
}

/* ───────── fechas ───────── */

export function dayLabel(day: string, today: string, language: Language): string {
  const t = letterTexts[language]
  if (day === today) return t.today
  if (day === addDays(today, -1)) return t.yesterday
  const isThisYear = day.slice(0, 4) === today.slice(0, 4)
  const text = formatKey(
    day,
    { weekday: "long", day: "numeric", month: "long", ...(!isThisYear && { year: "numeric" }) },
    language,
  )
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export const writtenAt = (createdAt: string | undefined, language: Language): string =>
  createdAt
    ? new Date(createdAt)
        .toLocaleTimeString(LOCALES[language], { hour: "numeric", minute: "2-digit", hour12: true })
        .replace(/\s/g, " ")
    : ""

/* ───────── textos ───────── */

/** Primeras palabras, sin partir ninguna. */
export function excerpt(text: string, max: number): string {
  if (text.length <= max) return text
  const cut = text.slice(0, max + 1)
  const lastSpace = cut.search(/\s\S*$/)
  return `${(lastSpace > 0 ? cut.slice(0, lastSpace) : text.slice(0, max)).replace(/[\s,;:.]+$/, "")}…`
}

const CHARS_PER_PAGE = 400

/** Reparte el texto en páginas de libro: cada párrafo empieza una y los largos se parten. */
export function bookPages(text: string): string[] {
  const pages: string[] = []
  for (const paragraph of text.split(/\n\s*\n/).map((part) => part.trim())) {
    let rest = paragraph
    while (rest.length > CHARS_PER_PAGE) {
      const lastSpace = rest.lastIndexOf(" ", CHARS_PER_PAGE)
      const end = lastSpace > CHARS_PER_PAGE * 0.6 ? lastSpace : CHARS_PER_PAGE
      pages.push(rest.slice(0, end).trim())
      rest = rest.slice(end).trim()
    }
    if (rest) pages.push(rest)
  }
  return pages.length ? pages : [""]
}

const RECENT_DAYS = 30

export function latestNews(
  letters: Letter[],
  partner: { id: string; name: string } | null,
  today: string,
  language: Language,
): string {
  const t = letterTexts[language]
  if (!partner) return t.forTwo
  const { name } = partner
  const latest = sortLetters(letters.filter(({ userId }) => userId === partner.id))[0]
  if (!latest) return t.noneFrom(name)
  const days = daysBetween(latest.date, today)
  if (days <= 0) return t.leftToday(name)
  if (days === 1) return t.leftYesterday(name)
  return days <= RECENT_DAYS ? t.lastWas(name, days) : t.longAgo(name)
}
