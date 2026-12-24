/** Texto del aviso. Sin dependencias, para poder probarlo fuera de Deno. */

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
}

const TITLES = new Map<GestureKind, (name: string) => string>([
  ["abrazo", (name) => `${name} te mandó un abrazo`],
  ["beso", (name) => `${name} te mandó un beso`],
  ["baile", (name) => `${name} te invita a bailar`],
  ["choque", (name) => `${name} quiere chocar las manos`],
  ["corazon", (name) => `A ${name === "Tu pareja" ? "tu pareja" : name} le encantó tu carta`],
])

export function gestureMessage({ author, kind, letter }: GestureNews): PushMessage {
  const title = TITLES.get(kind)
  if (!title) throw new RangeError(`gesto inválido: ${kind}`)
  return {
    title: title(author.trim() || "Tu pareja"),
    body: kind === "corazon" ? (letter ? `“${letter}”` : "Toca para verla") : "Toca para verlo en su diario 💕",
    url: "/?tab=diary",
    tag: `gesto-${kind}`,
  }
}
