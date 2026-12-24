/** Texto del aviso. Sin dependencias, para poder probarlo fuera de Deno. */

import type { Language } from "../_shared/language.ts"

/** igual que BATCH_MAX en src/lib/album/types.ts */
const MAX_PER_BATCH = 20

export interface PushMessage {
  title: string
  body: string
  url: string
  tag: string
}

interface AlbumNews {
  author: string
  album: string
  count: number
  /** el de quien lo recibe */
  language: Language
}

const WORDS = {
  es: {
    title: (name: string, count: number, album: string) =>
      `${name || "Tu pareja"} pegó ${count === 1 ? "una foto" : `${count} fotos`} en ${album}`,
    body: "Toca para verlas en el álbum 💕",
  },
  en: {
    title: (name: string, count: number, album: string) =>
      `${name || "Your partner"} added ${count === 1 ? "a photo" : `${count} photos`} to ${album}`,
    body: "Tap to see them in the album 💕",
  },
}

export function albumMessage({ author, album, count, language }: AlbumNews): PushMessage {
  if (!Number.isInteger(count) || count < 1 || count > MAX_PER_BATCH) throw new RangeError(`cantidad inválida: ${count}`)
  const words = WORDS[language]
  return { title: words.title(author.trim(), count, album), body: words.body, url: "/?tab=album", tag: "album" }
}
