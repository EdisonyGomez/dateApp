import { useEffect, useMemo, useState } from "react"
import { usePhotoUrls } from "@/hooks/usePhotoUrls"
import type { BookPhoto } from "@/lib/reader/pages"

export type ReaderPhoto = BookPhoto & { status: "loading" | "ready" | "failed" }

const WAITING: ReaderPhoto = { src: "", width: 1, height: 1, drawn: false, status: "loading" }
const NO_PHOTOS: string[] = []

/** Las fotos de la carta con su tamaño: hace falta para saber cuántas páginas ocupan. */
export function useBookPhotos(refs: string[] = NO_PHOTOS, handwritten: boolean): ReaderPhoto[] {
  // una por renglón; en blanco, la que todavía no tiene dirección
  const wanted = usePhotoUrls(refs).join("\n")
  const [photos, setPhotos] = useState<Record<string, ReaderPhoto>>({})

  useEffect(() => {
    let current = true
    const temporary: string[] = []
    for (const url of new Set(wanted.split("\n").filter(Boolean))) {
      void measure(url, temporary).then((size) => {
        if (current) setPhotos((known) => ({ ...known, [url]: { ...size, drawn: handwritten && url.startsWith("data:") } }))
      })
    }
    return () => {
      current = false
      temporary.forEach((src) => URL.revokeObjectURL(src))
    }
  }, [wanted, handwritten])

  const count = refs.length
  return useMemo(() => (count ? wanted.split("\n").map((url) => photos[url] ?? WAITING) : []), [count, wanted, photos])
}

async function measure(url: string, temporary: string[]): Promise<Omit<ReaderPhoto, "drawn">> {
  try {
    let src = url
    if (url.startsWith("data:")) {
      // cada hoja que gira repite la imagen: una dirección corta pesa menos que el dibujo entero
      src = URL.createObjectURL(await (await fetch(url)).blob())
      temporary.push(src)
    }
    const image = new Image()
    image.src = src
    await image.decode()
    return { src, width: image.naturalWidth, height: image.naturalHeight, status: "ready" }
  } catch {
    return { src: "", width: 1, height: 1, status: "failed" }
  }
}
