/** Texto del aviso. Sin dependencias, para poder probarlo fuera de Deno. */

import type { Language } from "../_shared/language.ts"

/** igual que GestureKind en src/lib/diary/gestures.ts */
export type GestureKind = "abrazo" | "beso" | "baile" | "choque" | "corazon"

export interface PushMessage {
  title: string
  body: string
  url: string
  tag: string
}

interface GestureNews {
  author: string
  kind: GestureKind
  /** título de la carta que recibió el corazón */
  letter?: string
  /** el de quien lo recibe */
  language: Language
}

interface Words {
  titles: Map<GestureKind, (name: string | null) => string>
  /** qué pasa al tocar el aviso */
  seeLetter: string
  seeGesture: string
}

/** `name` es null si la otra persona todavía no puso su nombre */
const WORDS: Record<Language, Words> = {
  es: {
    titles: new Map([
      ["abrazo", (name) => `${name ?? "Tu pareja"} te mandó un abrazo`],
      ["beso", (name) => `${name ?? "Tu pareja"} te mandó un beso`],
      ["baile", (name) => `${name ?? "Tu pareja"} te invita a bailar`],
      ["choque", (name) => `${name ?? "Tu pareja"} quiere chocar las manos`],
      ["corazon", (name) => `A ${name ?? "tu pareja"} le encantó tu carta`],
    ]),
    seeLetter: "Toca para verla",
    seeGesture: "Toca para verlo en su diario 💕",
  },
  en: {
    titles: new Map([
      ["abrazo", (name) => `${name ?? "Your partner"} sent you a hug`],
      ["beso", (name) => `${name ?? "Your partner"} sent you a kiss`],
      ["baile", (name) => `${name ?? "Your partner"} asks you to dance`],
      ["choque", (name) => `${name ?? "Your partner"} wants a high five`],
      ["corazon", (name) => `${name ?? "Your partner"} loved your letter`],
    ]),
    seeLetter: "Tap to see it",
    seeGesture: "Tap to see it in your diary 💕",
  },
}

export function gestureMessage({ author, kind, letter, language }: GestureNews): PushMessage {
  const words = WORDS[language]
  const title = words.titles.get(kind)
  if (!title) throw new RangeError(`gesto inválido: ${kind}`)
  return {
    title: title(author.trim() || null),
    body: kind === "corazon" ? (letter ? `“${letter}”` : words.seeLetter) : words.seeGesture,
    url: "/?tab=diary",
    tag: `gesto-${kind}`,
  }
}
