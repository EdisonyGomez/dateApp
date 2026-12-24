/**
 * ───────────────────────────────────────────────
 *  Utilidades de fecha timezone-safe
 * ───────────────────────────────────────────────
 *  Regla de oro: para fechas "de calendario" (sin hora) NUNCA usar
 *  new Date("YYYY-MM-DD") porque se interpreta como UTC medianoche y
 *  corre el día en zonas con offset negativo. Trabajamos con claves
 *  string "YYYY-MM-DD" y construimos Date desde sus partes.
 */

import { LOCALES, type Language } from "@/lib/i18n/language"

/** Normaliza cualquier fecha (date puro o ISO con hora/zona) a "YYYY-MM-DD". */
export const toDateKey = (value: string | null | undefined): string => {
  if (!value) return ""
  const m = value.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (m) return `${m[1]}-${m[2]}-${m[3]}`
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ""
  return keyFromDate(d)
}

/** Clave "YYYY-MM-DD" desde un Date (en su zona local). */
export const keyFromDate = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`

/** Clave de hoy en la zona local del usuario. */
export const todayKey = (): string => keyFromDate(new Date())

/** Suma (o resta) días a una clave y devuelve otra clave, sin corrimiento. */
export const addDays = (key: string, days: number): string => {
  const [y, m, d] = key.split("-").map(Number)
  return keyFromDate(new Date(y, m - 1, d + days))
}

/** Diferencia en días entre dos claves (b - a). */
export const daysBetween = (a: string, b: string): number => {
  const [ay, am, ad] = a.split("-").map(Number)
  const [by, bm, bd] = b.split("-").map(Number)
  const ms = new Date(by, bm - 1, bd).getTime() - new Date(ay, am - 1, ad).getTime()
  return Math.round(ms / 86_400_000)
}

const localDate = (key: string): Date => {
  const [y, m, d] = key.split("-").map(Number)
  return new Date(y, m - 1, d)
}

/** El día de una clave, escrito en el idioma pedido. */
export const formatKey = (key: string, options: Intl.DateTimeFormatOptions, language: Language): string =>
  key ? localDate(key).toLocaleDateString(LOCALES[language], options) : ""

/** "20 a 26 de dic de 2026": sin repetir lo que comparten las dos puntas. */
export const formatRange = (first: string, last: string, language: Language): string =>
  new Intl.DateTimeFormat(LOCALES[language], { day: "numeric", month: "short", year: "numeric" }).formatRange(
    localDate(first),
    localDate(last),
  )

/** Los siete días en el orden de `Date.getDay()`: del domingo al sábado. */
export const weekdayNames = (language: Language, weekday: "long" | "short" | "narrow"): string[] =>
  Array.from({ length: 7 }, (_, i) => formatKey(addDays("2024-01-07", i), { weekday }, language))
