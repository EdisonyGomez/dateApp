/**
 * Los ánimos de una carta y cómo los actúa el avatar. La base guarda
 * el id (ver diary_entries_mood_check); los ids viejos se conservan tal cual.
 */

import type { Feeling } from "@/lib/avatars/engine/moves"
import type { Language } from "@/lib/i18n"
import { moodTexts } from "./texts"

/** id → gesto del avatar; su nombre está en texts.ts */
const MOODS: Record<string, Feeling> = {
  happy: "feliz",
  excited: "emocionado",
  enamorado: "enamorado",
  grateful: "agradecido",
  calm: "tranquilo",
  neutral: "neutral",
  cansado: "cansado",
  sad: "triste",
  stressed: "estresado",

  feliz2: "emocionado",
  motivado: "animado",
  energico: "animado",
  proud: "orgulloso",
  optimista: "feliz",
  hopeful: "sonar",
  inspirado: "emocionado",
  creativo: "animado",
  agradecido2: "agradecido",
  bendecido: "agradecido",
  relajado: "tranquilo",
  aliviado: "tranquilo",
  sorprendido: "asombrado",

  soñador: "sonar",
  nostálgico: "sonar",
  pensativo: "pensar",
  reflexivo: "pensar",
  introspectivo: "tranquilo",
  sobrepensando: "confundido",
  confundido: "confundido",

  sleepy: "dormir",
  agotado: "cansado",
  agotado_emocionalmente: "cansado",
  aburrido: "aburrido",
  meh: "aburrido",
  sick: "enfermo",

  sensible: "triste",
  vulnerable: "triste",
  melancolico: "triste",
  dolido: "triste",

  worried: "asustado",
  ansioso: "asustado",
  scared: "asustado",
  estresado2: "estresado",
  frustrado: "enojado",
  irritado: "enojado",
  jealous: "enojado",
  mad: "enojado",
  explosivo: "enojado",
}

/** Ya no se ofrecen al escribir, pero hay cartas que los tienen. */
const RETIRED_MOODS: typeof MOODS = {
  cariñoso: "enamorado",
  meloso: "enamorado",
  tierno: "agradecido",
  apasionado: "enamorado",
  coqueto: "coqueto",
  travieso: "coqueto",
  spicy: "coqueto",
  atrevido: "coqueto",
  seductor: "coqueto",
  fogoso: "coqueto",
  horny: "coqueto",
}

export const WRITABLE_MOODS: string[] = Object.keys(MOODS)
/** los que se ven sin abrir la lista completa */
export const COMMON_MOODS: string[] = WRITABLE_MOODS.slice(0, 9)

const find = (mood: string) => (Object.keys(MOODS).includes(mood) ? MOODS[mood] : RETIRED_MOODS[mood])

export const feelingOf = (mood: string): Feeling => find(mood) ?? "neutral"

export function moodLabel(mood: string, language: Language): string {
  if (find(mood)) return moodTexts[language][mood]
  const words = mood.replace(/_/g, " ")
  return words.charAt(0).toUpperCase() + words.slice(1)
}

/** Lo que se ofrece al escribir; si la carta ya tenía un ánimo retirado, no se pierde. */
export const writableMoods = (current: string): string[] =>
  WRITABLE_MOODS.includes(current) ? WRITABLE_MOODS : [current, ...WRITABLE_MOODS]

/** Los ánimos que aparecen en estas cartas, del más al menos usado. */
export function moodsIn(letters: { mood: string }[]): string[] {
  const uses = new Map<string, number>()
  for (const { mood } of letters) uses.set(mood, (uses.get(mood) ?? 0) + 1)
  return [...uses].sort(([, a], [, b]) => b - a).map(([mood]) => mood)
}
