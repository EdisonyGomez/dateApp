import { describe, expect, it } from "vitest"
import { exifDay, photoDay } from "./photoDate"

/**
 * JPEG mínimo con la fecha escrita según la norma EXIF 2.3: SOI, APP1 "Exif",
 * cabecera TIFF, IFD0 → (ExifIFD → DateTimeOriginal) o DateTime.
 */
function jpegWithDate(date: string, { littleEndian = false, original = true, leadingApp0 = false } = {}): Uint8Array {
  const tiff = new DataView(new ArrayBuffer(8 + 18 + 18 + 20))
  const u16 = (o: number, v: number) => tiff.setUint16(o, v, littleEndian)
  const u32 = (o: number, v: number) => tiff.setUint32(o, v, littleEndian)
  const text = (o: number) => [...`${date}\0`].forEach((c, i) => tiff.setUint8(o + i, c.charCodeAt(0)))
  const entry = (o: number, tag: number, type: number, count: number, value: number) => {
    u16(o, tag); u16(o + 2, type); u32(o + 4, count); u32(o + 8, value)
  }
  tiff.setUint16(0, littleEndian ? 0x4949 : 0x4d4d)
  u16(2, 42); u32(4, 8)
  u16(8, 1)
  if (original) {
    entry(10, 0x8769, 4, 1, 26)
    u16(26, 1)
    entry(28, 0x9003, 2, 20, 44)
  } else {
    entry(10, 0x0132, 2, 20, 44)
  }
  text(44)
  const body = [...new TextEncoder().encode("Exif\0\0"), ...new Uint8Array(tiff.buffer)]
  const segment = (marker: number, data: number[]) => [0xff, marker, (data.length + 2) >> 8, (data.length + 2) & 255, ...data]
  return new Uint8Array([0xff, 0xd8, ...(leadingApp0 ? segment(0xe0, [74, 70, 73, 70, 0]) : []), ...segment(0xe1, body), 0xff, 0xda])
}

describe("leer de la foto el día en que se tomó", () => {
  it("usa la fecha de captura que guarda la cámara", () => {
    expect(exifDay(jpegWithDate("2025:07:18 16:20:05"))).toBe("2025-07-18")
  })

  it("entiende las dos formas de ordenar los bytes y los segmentos previos", () => {
    expect(exifDay(jpegWithDate("2024:12:05 09:00:00", { littleEndian: true, leadingApp0: true }))).toBe("2024-12-05")
  })

  it("si no está la de captura, sirve la fecha general de la imagen", () => {
    expect(exifDay(jpegWithDate("2023:02:14 20:00:00", { original: false }))).toBe("2023-02-14")
  })

  it.each([
    ["sin fecha válida", jpegWithDate("0000:00:00 00:00:00")],
    ["con un día imposible", jpegWithDate("2025:02:31 10:00:00")],
    ["un PNG", new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a])],
    ["un archivo vacío", new Uint8Array()],
    ["un JPEG cortado a la mitad", jpegWithDate("2025:07:18 16:20:05").slice(0, 40)],
  ])("%s: no inventa una fecha", (_name, bytes) => {
    expect(exifDay(bytes)).toBeNull()
  })
})

describe("día de la foto", () => {
  const now = new Date(2026, 11, 24, 12)

  it("prefiere lo que dice la foto a la fecha del archivo", async () => {
    const file = new File([jpegWithDate("2025:07:18 16:20:05")], "a.jpg", { lastModified: +new Date(2026, 5, 1) })
    expect(await photoDay(file, now)).toBe("2025-07-18")
  })

  it("sin datos en la foto usa la fecha del archivo, en hora local", async () => {
    const file = new File(["x"], "a.png", { lastModified: +new Date(2026, 0, 31, 23, 30) })
    expect(await photoDay(file, now)).toBe("2026-01-31")
  })

  it("una cámara con el reloj adelantado no manda la foto al futuro", async () => {
    const file = new File([jpegWithDate("2031:01:01 00:00:00")], "a.jpg", { lastModified: +now })
    expect(await photoDay(file, now)).toBe("2026-12-24")
  })
})
