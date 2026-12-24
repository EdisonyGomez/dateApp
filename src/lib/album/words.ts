/** Frases del álbum que salen de las fotos. */

import { formatKey } from "@/lib/date"
import type { Language } from "@/lib/i18n"
import { albumWords } from "./texts"
import type { AlbumPhoto } from "./types"

export function albumSubtitle(photos: AlbumPhoto[], language: Language): string {
  const t = albumWords[language]
  if (photos.length === 0) return t.ready
  const first = photos.map((photo) => photo.takenOn).sort()[0]
  return t.since(photos.length, formatKey(first, { month: "long", year: "numeric" }, language))
}

export function describePhoto({ caption, takenOn }: Pick<AlbumPhoto, "caption" | "takenOn">, language: Language): string {
  const day = () => formatKey(takenOn, { day: "numeric", month: "long", year: "numeric" }, language)
  return caption || albumWords[language].photoFrom(day())
}

export function unpastedNotice(failed: number, pasted: number, language: Language): string {
  const { noneUploaded, someUploaded } = albumWords[language]
  return pasted === 0 ? noneUploaded(failed) : someUploaded(failed)
}
