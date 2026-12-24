/**
 * Los ánimos de una carta: cómo se llaman y cómo los actúa el avatar. La base guarda
 * el id (ver diary_entries_mood_check); los ids viejos se conservan tal cual.
 */

import type { Feeling } from "@/lib/avatars/engine/moves"

/** id → [nombre sin género, gesto del avatar] */
const MOODS: Record<string, [label: string, feeling: Feeling]> = {
  happy: ["Feliz", "feliz"],
  excited: ["Con emoción", "emocionado"],
  enamorado: ["Con mariposas", "enamorado"],
  grateful: ["Con gratitud", "agradecido"],
  calm: ["En calma", "tranquilo"],
  neutral: ["Normal", "neutral"],
  cansado: ["Con cansancio", "cansado"],
  sad: ["Con tristeza", "triste"],
  stressed: ["Con estrés", "estresado"],

  feliz2: ["Muy feliz", "emocionado"],
  motivado: ["Con motivación", "animado"],
  energico: ["Con energía", "animado"],
  proud: ["Con orgullo", "orgulloso"],
  optimista: ["Con optimismo", "feliz"],
  hopeful: ["Con esperanza", "sonar"],
  inspirado: ["Con inspiración", "emocionado"],
  creativo: ["Con creatividad", "animado"],
  agradecido2: ["Con mucha gratitud", "agradecido"],
  bendecido: ["Con bendiciones", "agradecido"],
  relajado: ["En modo relax", "tranquilo"],
  aliviado: ["Con alivio", "tranquilo"],
  sorprendido: ["Con sorpresa", "asombrado"],

  soñador: ["En las nubes", "sonar"],
  nostálgico: ["Con nostalgia", "sonar"],
  pensativo: ["Pensando", "pensar"],
  reflexivo: ["En reflexión", "pensar"],
  introspectivo: ["Mirando hacia adentro", "tranquilo"],
  sobrepensando: ["Sobrepensando", "confundido"],
  confundido: ["Con dudas", "confundido"],

  sleepy: ["Con sueño", "dormir"],
  agotado: ["Sin energía", "cansado"],
  agotado_emocionalmente: ["Con el alma cansada", "cansado"],
  aburrido: ["Con aburrimiento", "aburrido"],
  meh: ["Más o menos", "aburrido"],
  sick: ["Con malestar", "enfermo"],

  sensible: ["Sensible", "triste"],
  vulnerable: ["Vulnerable", "triste"],
  melancolico: ["Con melancolía", "triste"],
  dolido: ["Con dolor", "triste"],

  worried: ["Con preocupación", "asustado"],
  ansioso: ["Con ansiedad", "asustado"],
  scared: ["Con miedo", "asustado"],
  estresado2: ["Con mucho estrés", "estresado"],
  frustrado: ["Con frustración", "enojado"],
  irritado: ["Con irritación", "enojado"],
  jealous: ["Con celos", "enojado"],
  mad: ["Con rabia", "enojado"],
  explosivo: ["A punto de explotar", "enojado"],
}

/** Ya no se ofrecen al escribir, pero hay cartas que los tienen. */
const RETIRED_MOODS: typeof MOODS = {
  cariñoso: ["Con cariño", "enamorado"],
  meloso: ["Con ganas de mimos", "enamorado"],
  tierno: ["Con ternura", "agradecido"],
  apasionado: ["Con pasión", "enamorado"],
  coqueto: ["Con coquetería", "coqueto"],
  travieso: ["Con travesura", "coqueto"],
  spicy: ["Con picardía", "coqueto"],
  atrevido: ["Con atrevimiento", "coqueto"],
  seductor: ["Con seducción", "coqueto"],
  fogoso: ["Con fuego", "coqueto"],
  horny: ["Con ganas", "coqueto"],
}

export const WRITABLE_MOODS: string[] = Object.keys(MOODS)
/** los que se ven sin abrir la lista completa */
export const COMMON_MOODS: string[] = WRITABLE_MOODS.slice(0, 9)

const find = (mood: string) => (Object.keys(MOODS).includes(mood) ? MOODS[mood] : RETIRED_MOODS[mood])

export const feelingOf = (mood: string): Feeling => find(mood)?.[1] ?? "neutral"

export function moodLabel(mood: string): string {
  const known = find(mood)
  if (known) return known[0]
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
