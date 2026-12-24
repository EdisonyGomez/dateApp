/**
 * ───────────────────────────────────────────────
 *  Holidays engine (pure) — Colombia 🇨🇴 & USA 🇺🇸
 * ───────────────────────────────────────────────
 *  Holidays are COMPUTED per year, not hardcoded per date. That means
 *  Easter-based feasts (Meeus algorithm), Colombia's "Ley Emiliani"
 *  (move to next Monday) and USA's nth-weekday federal holidays all
 *  resolve correctly for any year.
 *
 *  Everything works on "YYYY-MM-DD" keys, timezone-safe.
 */

import { addDays } from "@/lib/date"

export type Country = "CO" | "US"

/** Su nombre y su historia están en `texts.ts`. */
export type HolidayId =
  | "newYear"
  | "mlk"
  | "presidents"
  | "memorial"
  | "juneteenth"
  | "usIndependence"
  | "usLabor"
  | "columbus"
  | "veterans"
  | "thanksgiving"
  | "christmas"
  | "epiphany"
  | "saintJoseph"
  | "maundyThursday"
  | "goodFriday"
  | "labor"
  | "ascension"
  | "corpusChristi"
  | "sacredHeart"
  | "peterAndPaul"
  | "coIndependence"
  | "boyaca"
  | "assumption"
  | "diversity"
  | "allSaints"
  | "cartagena"
  | "immaculate"

export interface Holiday {
  dateKey: string
  id: HolidayId
  country: Country
  flag: string
}

/* ───────── helpers de fecha ───────── */

const pad = (n: number) => String(n).padStart(2, "0")
const keyOf = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`
const dowOf = (key: string): number => {
  const [y, m, d] = key.split("-").map(Number)
  return new Date(y, m - 1, d).getDay() // 0=Sun..6=Sat
}

/** n-ésimo día de semana del mes (weekday 0=Dom..6=Sáb). */
const nthWeekday = (year: number, month: number, weekday: number, n: number): string => {
  const firstDow = new Date(year, month - 1, 1).getDay()
  const day = 1 + ((weekday - firstDow + 7) % 7) + (n - 1) * 7
  return keyOf(year, month, day)
}

/** Último día de semana del mes. */
const lastWeekday = (year: number, month: number, weekday: number): string => {
  const lastDay = new Date(year, month, 0).getDate()
  const lastDow = new Date(year, month - 1, lastDay).getDay()
  const day = lastDay - ((lastDow - weekday + 7) % 7)
  return keyOf(year, month, day)
}

/** Ley Emiliani: si no cae lunes, se traslada al lunes siguiente. */
const emiliani = (key: string): string => {
  const dow = dowOf(key)
  if (dow === 1) return key
  return addDays(key, (1 - dow + 7) % 7)
}

/** Domingo de Pascua (algoritmo de Meeus/Jones/Butcher). */
const easterSunday = (year: number): string => {
  const a = year % 19
  const b = Math.floor(year / 100)
  const c = year % 100
  const d = Math.floor(b / 4)
  const e = b % 4
  const f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4)
  const k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const month = Math.floor((h + l - 7 * m + 114) / 31)
  const day = ((h + l - 7 * m + 114) % 31) + 1
  return keyOf(year, month, day)
}

/* ───────── festivos por país ───────── */

const usHolidays = (year: number): Holiday[] => {
  const flag = "🇺🇸"
  const h = (dateKey: string, id: HolidayId): Holiday => ({ dateKey, id, country: "US", flag })
  return [
    h(keyOf(year, 1, 1), "newYear"),
    h(nthWeekday(year, 1, 1, 3), "mlk"),
    h(nthWeekday(year, 2, 1, 3), "presidents"),
    h(lastWeekday(year, 5, 1), "memorial"),
    h(keyOf(year, 6, 19), "juneteenth"),
    h(keyOf(year, 7, 4), "usIndependence"),
    h(nthWeekday(year, 9, 1, 1), "usLabor"),
    h(nthWeekday(year, 10, 1, 2), "columbus"),
    h(keyOf(year, 11, 11), "veterans"),
    h(nthWeekday(year, 11, 4, 4), "thanksgiving"),
    h(keyOf(year, 12, 25), "christmas"),
  ]
}

const coHolidays = (year: number): Holiday[] => {
  const flag = "🇨🇴"
  const easter = easterSunday(year)
  const h = (dateKey: string, id: HolidayId): Holiday => ({ dateKey, id, country: "CO", flag })
  return [
    h(keyOf(year, 1, 1), "newYear"),
    h(emiliani(keyOf(year, 1, 6)), "epiphany"),
    h(emiliani(keyOf(year, 3, 19)), "saintJoseph"),
    h(addDays(easter, -3), "maundyThursday"),
    h(addDays(easter, -2), "goodFriday"),
    h(keyOf(year, 5, 1), "labor"),
    h(addDays(easter, 43), "ascension"),
    h(addDays(easter, 64), "corpusChristi"),
    h(addDays(easter, 71), "sacredHeart"),
    h(emiliani(keyOf(year, 6, 29)), "peterAndPaul"),
    h(keyOf(year, 7, 20), "coIndependence"),
    h(keyOf(year, 8, 7), "boyaca"),
    h(emiliani(keyOf(year, 8, 15)), "assumption"),
    h(emiliani(keyOf(year, 10, 12)), "diversity"),
    h(emiliani(keyOf(year, 11, 1)), "allSaints"),
    h(emiliani(keyOf(year, 11, 11)), "cartagena"),
    h(keyOf(year, 12, 8), "immaculate"),
    h(keyOf(year, 12, 25), "christmas"),
  ]
}

/** Todos los festivos (CO + US) de un año. */
export const holidaysForYear = (year: number): Holiday[] => [
  ...coHolidays(year),
  ...usHolidays(year),
]

/** Mapa dateKey → festivos, para pintar la grilla. */
export const holidaysByDateKey = (year: number): Map<string, Holiday[]> => {
  const map = new Map<string, Holiday[]>()
  for (const holiday of holidaysForYear(year)) {
    const arr = map.get(holiday.dateKey)
    if (arr) arr.push(holiday)
    else map.set(holiday.dateKey, [holiday])
  }
  return map
}
