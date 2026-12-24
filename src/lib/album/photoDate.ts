/**
 * Día en que se tomó una foto. Las cámaras lo guardan dentro del JPEG (EXIF); hay
 * que leerlo antes de comprimir, porque al re-codificar se pierde.
 */

import { keyFromDate } from "@/lib/date"

const TAG_DATE_TIME = 0x0132
const TAG_EXIF_BLOCK = 0x8769
const TAG_DATE_TIME_ORIGINAL = 0x9003

/** Los metadatos van al principio: no hace falta leer la foto entera. */
const HEADER_BYTES = 256 * 1024

/** Devuelve YYYY-MM-DD, o null si no hay una fecha creíble. */
export function exifDay(bytes: Uint8Array): string | null {
  try {
    const tiff = findTiff(new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength))
    if (!tiff) return null
    const littleEndian = tiff.getUint16(0) === 0x4949
    const main = readTags(tiff, tiff.getUint32(4, littleEndian), littleEndian)
    const exifBlock = main.get(TAG_EXIF_BLOCK)
    const capture = exifBlock && readTags(tiff, exifBlock, littleEndian).get(TAG_DATE_TIME_ORIGINAL)
    return parseDay(tiff, capture) ?? parseDay(tiff, main.get(TAG_DATE_TIME))
  } catch (error) {
    if (error instanceof RangeError) return null // archivo cortado o malformado
    throw error
  }
}

/** Recorre los segmentos del JPEG hasta el que lleva los datos EXIF. */
function findTiff(view: DataView): DataView | null {
  if (view.byteLength < 4 || view.getUint16(0) !== 0xffd8) return null
  for (let offset = 2; offset + 4 <= view.byteLength; ) {
    const marker = view.getUint16(offset)
    if (marker >> 8 !== 0xff || marker === 0xffda) return null
    const isExif = marker === 0xffe1 && view.getUint32(offset + 4) === 0x45786966
    if (isExif) return new DataView(view.buffer, view.byteOffset + offset + 10)
    offset += 2 + view.getUint16(offset + 2)
  }
  return null
}

/** Etiqueta → valor (o posición del valor, si ocupa más de 4 bytes). */
function readTags(tiff: DataView, start: number, littleEndian: boolean): Map<number, number> {
  const count = tiff.getUint16(start, littleEndian)
  return new Map(
    Array.from({ length: count }, (_, i) => {
      const entry = start + 2 + i * 12
      return [tiff.getUint16(entry, littleEndian), tiff.getUint32(entry + 8, littleEndian)] as const
    }),
  )
}

/** "2025:07:18 16:20:05" → "2025-07-18" */
function parseDay(tiff: DataView, offset: number | undefined): string | null {
  if (!offset) return null
  const text = Array.from({ length: 10 }, (_, i) => String.fromCharCode(tiff.getUint8(offset + i))).join("")
  const match = text.match(/^(\d{4}):(\d{2}):(\d{2})$/)
  if (!match) return null
  const [year, month, day] = match.slice(1).map(Number)
  const key = match.slice(1).join("-")
  // un día imposible (31 de febrero, mes 00) no sobrevive la ida y vuelta
  return keyFromDate(new Date(year, month - 1, day)) === key ? key : null
}

/** Mejor fecha disponible para un archivo, nunca posterior a hoy. */
export async function photoDay(file: File, now = new Date()): Promise<string> {
  const header = new Uint8Array(await file.slice(0, HEADER_BYTES).arrayBuffer())
  const today = keyFromDate(now)
  const day = exifDay(header) ?? keyFromDate(new Date(file.lastModified))
  return day > today ? today : day
}
