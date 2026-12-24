/** La hora del diario: qué luz tiene la escena y cómo saluda. */

import type { Language } from "@/lib/i18n"
import { clockTexts } from "./texts"

export type PartOfDay = "manana" | "dia" | "tarde" | "noche"

export function partOfDay(hour: number): PartOfDay {
  if (hour < 5 || hour >= 19) return "noche"
  if (hour < 11) return "manana"
  return hour < 17 ? "dia" : "tarde"
}

export function greeting(hour: number, language: Language): string {
  const { morning, afternoon, night } = clockTexts[language]
  if (hour < 5 || hour >= 19) return night
  return hour < 12 ? morning : afternoon
}
