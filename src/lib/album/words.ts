/** Frases del álbum que dependen de cantidades y fechas. */

import type { AlbumPhoto } from "./types"

const dateOf = (key: string) => {
  const [year, month, day] = key.split("-").map(Number)
  return new Date(year, month - 1, day)
}
const month = new Intl.DateTimeFormat("es", { month: "long", year: "numeric" })
const day = new Intl.DateTimeFormat("es", { day: "numeric", month: "long", year: "numeric" })

const count = (photos: number) => (photos === 1 ? "1 foto" : `${photos} fotos`)

export function albumSubtitle(photos: AlbumPhoto[]): string {
  if (photos.length === 0) return "Listo para la primera foto"
  const first = photos.map((photo) => photo.takenOn).sort()[0]
  return `${count(photos.length)}, desde ${month.format(dateOf(first))}`
}

export const describePhoto = (photo: Pick<AlbumPhoto, "caption" | "takenOn">): string =>
  photo.caption || `Foto del ${day.format(dateOf(photo.takenOn))}`

export const pasteLabel = (photos: number): string => `Pegar ${count(photos)}`

export const partnerPasted = (name: string | undefined, photos: number): string =>
  `${name || "Tu pareja"} pegó ${photos === 1 ? "una foto" : count(photos)}`

export const unreadableNotice = (names: string[]): string =>
  names.length === 1
    ? `“${names[0]}” no se pudo abrir. Guárdala como JPG y prueba de nuevo.`
    : `${names.length} fotos no se pudieron abrir. Guárdalas como JPG y prueba de nuevo.`

export function unpastedNotice(failed: number, pasted: number): string {
  if (pasted === 0) return `${failed === 1 ? "La foto no se pudo" : "Las fotos no se pudieron"} subir. Revisa tu conexión e inténtalo de nuevo.`
  return `${failed === 1 ? "Una foto no se pudo" : `${failed} fotos no se pudieron`} subir. Las demás ya están en el álbum.`
}
