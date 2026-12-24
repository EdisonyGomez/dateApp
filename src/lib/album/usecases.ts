/**
 * Lo que se puede hacer con el álbum, sin saber quién guarda los archivos ni las
 * filas. Supabase entra por los puertos de abajo (ver supabaseAlbum.ts).
 */

import { decorationFor } from "./decoration"
import type { AlbumPhoto } from "./types"

/** Foto ya reducida en el dispositivo, lista para subir. */
export interface PreparedPhoto {
  photo: File
  thumb: File
  width: number
  height: number
  takenOn: string
}

export interface PhotoDraft extends PreparedPhoto {
  /** identifica la fila en la bandeja mientras no existe en el álbum */
  key: string
  caption: string
}

export type NewAlbumPhoto = Pick<
  AlbumPhoto,
  "path" | "thumbPath" | "width" | "height" | "caption" | "takenOn" | "frame" | "sticker"
>

/* ───────── puertos ───────── */

export interface PhotoFiles {
  /** devuelve la ruta con la que quedó guardado */
  upload(file: File): Promise<string>
  remove(paths: string[]): Promise<void>
}

export interface PhotoRecords {
  addPhotos(rows: NewAlbumPhoto[]): Promise<AlbumPhoto[]>
  removePhoto(id: string): Promise<void>
}

export interface PartnerNotifier {
  photosPasted(count: number): Promise<void>
}

/* ───────── pegar ───────── */

const PARALLEL_UPLOADS = 3

interface PasteOptions {
  alreadyInAlbum: number
  onProgress?: (done: number) => void
}

export async function pastePhotos(
  drafts: PhotoDraft[],
  { alreadyInAlbum, onProgress }: PasteOptions,
  { files, records, partner }: { files: PhotoFiles; records: PhotoRecords; partner: PartnerNotifier },
): Promise<{ pasted: AlbumPhoto[]; failed: PhotoDraft[] }> {
  let done = 0
  const uploads = await mapInParallel(drafts, PARALLEL_UPLOADS, async (draft) => {
    const stored = await uploadPair(draft, files)
    onProgress?.(++done)
    return stored
  })

  const rows: NewAlbumPhoto[] = []
  const failed: PhotoDraft[] = []
  drafts.forEach((draft, i) => {
    const stored = uploads[i]
    if (!stored) return failed.push(draft)
    const { width, height, takenOn } = draft
    rows.push({
      ...stored,
      width,
      height,
      takenOn,
      caption: draft.caption.trim(),
      ...decorationFor(alreadyInAlbum + rows.length, draft),
    })
  })
  if (rows.length === 0) return { pasted: [], failed }

  let pasted: AlbumPhoto[]
  try {
    pasted = await records.addPhotos(rows)
  } catch (error) {
    await files.remove(rows.flatMap((row) => [row.path, row.thumbPath]))
    throw error
  }

  // el aviso es un extra: las fotos ya quedaron pegadas
  await partner.photosPasted(pasted.length).catch((error) => console.error("No se pudo avisar a la pareja:", error))
  return { pasted, failed }
}

/** Sube foto y miniatura; si una falla no deja la otra suelta y devuelve null. */
async function uploadPair(draft: PhotoDraft, files: PhotoFiles) {
  const results = await Promise.allSettled([files.upload(draft.photo), files.upload(draft.thumb)])
  const [photo, thumb] = results
  if (photo.status === "fulfilled" && thumb.status === "fulfilled") return { path: photo.value, thumbPath: thumb.value }

  const stored = results.flatMap((result) => (result.status === "fulfilled" ? [result.value] : []))
  if (stored.length) await files.remove(stored)
  return null
}

/** Como Promise.all, con un tope de tareas a la vez; respeta el orden. */
async function mapInParallel<T, R>(items: T[], limit: number, task: (item: T) => Promise<R>): Promise<R[]> {
  const results = new Array<R>(items.length)
  let nextIndex = 0
  const worker = async () => {
    while (nextIndex < items.length) {
      const index = nextIndex++
      results[index] = await task(items[index])
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker))
  return results
}

/* ───────── quitar ───────── */

/** Primero la fila: si no se puede, los archivos siguen en su sitio. */
export async function takeOutPhoto(
  photo: Pick<AlbumPhoto, "id" | "path" | "thumbPath">,
  { files, records }: { files: PhotoFiles; records: PhotoRecords },
): Promise<void> {
  await records.removePhoto(photo.id)
  await files.remove([photo.path, photo.thumbPath])
}
