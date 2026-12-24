/** Convierte lo que se eligió en la galería en algo listo para subir y para dibujar. */

import { openPhoto, shrinkPhoto } from "@/lib/compressPhoto"
import { contextOf, createCanvas, type Picture } from "./art/shapes"
import { photoDay } from "./photoDate"
import type { PreparedPhoto } from "./usecases"

/** se ve nítida en la cuadrícula hasta en pantallas 3x */
const THUMB_SHORT_SIDE = 420
/** una foto nunca ocupa más que esto dentro de su página */
const PAGE_SHORT_SIDE = 900

/** Lanza un error si el navegador no puede abrir la foto. */
export async function preparePhoto(file: File): Promise<PreparedPhoto> {
  const takenOn = await photoDay(file)
  const image = await openPhoto(file, file.name)
  // siempre se re-codifica, aunque pese poco: así no viaja la ubicación donde se tomó
  const photo = await shrinkPhoto(image)
  const thumb = await shrinkPhoto(image, THUMB_SHORT_SIDE)
  if (!photo || !thumb) throw new Error("El navegador no pudo preparar la foto")
  return { photo, thumb, width: image.naturalWidth, height: image.naturalHeight, takenOn }
}

/** Imagen reducida a lo que cabe en una página: ocupa mucha menos memoria. */
export async function pagePicture(source: Blob | string): Promise<Picture> {
  const image = typeof source === "string" ? await fetchImage(source) : await openPhoto(source)
  const { naturalWidth: width, naturalHeight: height } = image
  const scale = PAGE_SHORT_SIDE / Math.min(width, height)
  if (scale >= 1) return image
  const canvas = createCanvas(width * scale, height * scale)
  const g = contextOf(canvas)
  g.imageSmoothingQuality = "high"
  g.drawImage(image, 0, 0, canvas.width, canvas.height)
  return canvas
}

async function fetchImage(url: string): Promise<HTMLImageElement> {
  const image = new Image()
  image.crossOrigin = "anonymous" // sin esto WebGL rechaza el lienzo donde se dibuja
  image.src = url
  await image.decode()
  return image
}
