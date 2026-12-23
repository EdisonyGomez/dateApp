/**
 * TEMPORAL — comprime las fotos subidas antes de que existiera compressPhoto.
 * Quitar junto con src/temp y su enlace en App.tsx cuando se haya ejecutado.
 *
 * Regla: ningún original se borra hasta que (1) hay una copia comprobada, (2) la entrada
 * ya apunta a la versión ligera y (3) la persona lo confirma.
 */
import { strFromU8, strToU8, unzipSync, zipSync } from "three/examples/jsm/libs/fflate.module.js"
import { compressPhoto } from "@/lib/compressPhoto"
import { DIARY_PHOTOS_BUCKET, toPhotoPath } from "@/lib/diaryPhotos"
import { supabase } from "@/lib/supabase"

const MANIFEST = "manifest.json"
const LOG_KEY = "photo-migration-log"

export type Files = Record<string, Uint8Array>
export type Swap = { oldPath: string; oldRef: string; newPath: string; before: number; after: number }
type Stored = { path: string; size: number }
type Entry = { id: string; date: string; title: string; photos: string[] }
type Manifest = { files: { path: string; sha256: string }[]; entries: Entry[] }
type Progress = (done: number, total: number) => void

const bucket = () => supabase.storage.from(DIARY_PHOTOS_BUCKET)

/* ───────── registro de cambios (sobrevive a una recarga) ───────── */
export const readLog = (userId: string): Swap[] => JSON.parse(localStorage.getItem(`${LOG_KEY}:${userId}`) ?? "[]")
const writeLog = (userId: string, log: Swap[]) => localStorage.setItem(`${LOG_KEY}:${userId}`, JSON.stringify(log))

/* ───────── lectura ───────── */
export async function listFiles(userId: string): Promise<Stored[]> {
  const { data, error } = await bucket().list(userId, { limit: 1000 })
  if (error) throw error
  return data.filter((f) => f.id).map((f) => ({ path: `${userId}/${f.name}`, size: f.metadata?.size ?? 0 }))
}

async function ownEntries(userId: string): Promise<Entry[]> {
  const { data, error } = await supabase.from("diary_entries").select("id, date, title, photos").eq("user_id", userId)
  if (error) throw error
  return data
    .map((e) => ({ ...e, photos: (e.photos ?? []) as string[] }))
    .filter((e) => e.photos.some((ref) => toPhotoPath(ref) !== null))
}

async function download(path: string): Promise<Uint8Array> {
  const { data, error } = await bucket().download(path)
  if (error) throw error
  return new Uint8Array(await data.arrayBuffer())
}

async function sha256(bytes: Uint8Array): Promise<string> {
  const hash = await crypto.subtle.digest("SHA-256", bytes as BufferSource)
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, "0")).join("")
}

/* ───────── 1) copia de seguridad ───────── */
export async function createBackup(userId: string, onProgress: Progress): Promise<Blob> {
  const stored = await listFiles(userId)
  const entries = await ownEntries(userId)
  const files: Files = {}
  const manifest: Manifest = {
    files: [],
    // los dibujos a mano van dentro de la propia entrada y no se tocan
    entries: entries.map((e) => ({ ...e, photos: e.photos.filter((ref) => toPhotoPath(ref) !== null) })),
  }
  for (const [i, { path, size }] of stored.entries()) {
    const bytes = await download(path)
    if (bytes.length !== size) throw new Error(`${path}: descarga incompleta`)
    files[path] = bytes
    manifest.files.push({ path, sha256: await sha256(bytes) })
    onProgress(i + 1, stored.length)
  }
  files[MANIFEST] = strToU8(JSON.stringify(manifest, null, 2))
  return new Blob([zipSync(files, { level: 0 })], { type: "application/zip" })
}

/** Lee el ZIP guardado y exige que contenga, intactos, todos los originales que hay ahora. */
export async function verifyBackup(userId: string, zip: File): Promise<Files> {
  let files: Files
  try {
    files = unzipSync(new Uint8Array(await zip.arrayBuffer()))
  } catch {
    throw new Error("El archivo no es un ZIP válido o está incompleto. Descárgalo de nuevo.")
  }
  if (!files[MANIFEST]) throw new Error("Este archivo no es la copia de las fotos.")
  const manifest: Manifest = JSON.parse(strFromU8(files[MANIFEST]))
  const hashes = new Map(manifest.files.map((f) => [f.path, f.sha256]))
  const migrated = new Set(readLog(userId).map((s) => s.newPath))

  for (const { path } of await listFiles(userId)) {
    if (migrated.has(path)) continue
    if (!files[path] || !hashes.has(path)) throw new Error("A la copia le faltan fotos. Descárgala de nuevo.")
    if ((await sha256(files[path])) !== hashes.get(path)) throw new Error("La copia está dañada. Descárgala de nuevo.")
  }
  delete files[MANIFEST]
  return files
}

/* ───────── cambio de referencias en las entradas ───────── */
/** Cambia `from` por `to` en las entradas que lo usen. Devuelve la referencia anterior. */
async function replaceRef(userId: string, from: string, to: string): Promise<string | null> {
  let previous: string | null = null
  for (const entry of await ownEntries(userId)) {
    const ref = entry.photos.find((r) => toPhotoPath(r) === from)
    if (!ref) continue
    const photos = entry.photos.map((r) => (r === ref ? to : r))
    // no se usa updateDiaryEntry: esa función borra al momento la foto sustituida
    const { data, error } = await supabase.from("diary_entries").update({ photos }).eq("id", entry.id).select("id")
    if (error) throw error
    if (!data.length) throw new Error("No se pudo actualizar la entrada")
    previous = ref
  }
  return previous
}

/* ───────── 2) comprimir ───────── */
export async function compressAll(userId: string, backup: Files, onProgress: Progress) {
  const used = new Set((await ownEntries(userId)).flatMap((e) => e.photos.map(toPhotoPath)))
  const pending = Object.keys(backup).filter((path) => used.has(path))
  const errors: string[] = []
  let skipped = 0

  for (const [i, oldPath] of pending.entries()) {
    try {
      const bytes = backup[oldPath]
      const original = new File([bytes as BlobPart], oldPath.split("/").pop()!)
      const light = await compressPhoto(original)
      if (light === original) {
        skipped++
      } else {
        const newPath = `${userId}/${crypto.randomUUID()}.${light.name.split(".").pop()}`
        const { error } = await bucket().upload(newPath, light, { cacheControl: "31536000" })
        if (error) throw error
        try {
          if ((await download(newPath)).length !== light.size) throw new Error("La subida quedó incompleta")
          const oldRef = await replaceRef(userId, oldPath, newPath)
          if (!oldRef) throw new Error("La entrada cambió mientras tanto")
          writeLog(userId, [...readLog(userId), { oldPath, oldRef, newPath, before: bytes.length, after: light.size }])
        } catch (err) {
          // solo se quita la versión ligera si ninguna entrada llegó a usarla
          const inUse = (await ownEntries(userId)).some((e) => e.photos.some((r) => toPhotoPath(r) === newPath))
          if (!inUse) await bucket().remove([newPath])
          throw err
        }
      }
    } catch (err) {
      errors.push(`${oldPath.split("/").pop()}: ${err instanceof Error ? err.message : String(err)}`)
    }
    onProgress(i + 1, pending.length)
  }
  return { skipped, errors }
}

/* ───────── deshacer (mientras existan los originales) ───────── */
export async function undoAll(userId: string, onProgress: Progress) {
  const log = readLog(userId)
  for (const [i, swap] of log.entries()) {
    if (await replaceRef(userId, swap.newPath, swap.oldRef)) {
      const { error } = await bucket().remove([swap.newPath])
      if (error) throw error
    }
    writeLog(userId, log.slice(i + 1))
    onProgress(i + 1, log.length)
  }
}

/* ───────── 3) borrar originales ───────── */
export async function deleteOriginals(userId: string) {
  const log = readLog(userId)
  const used = new Set((await ownEntries(userId)).flatMap((e) => e.photos.map(toPhotoPath)))
  const stored = new Set((await listFiles(userId)).map((f) => f.path))
  // solo si la entrada usa la versión ligera, esta existe y nadie usa ya el original
  const safe = log.filter((s) => used.has(s.newPath) && stored.has(s.newPath) && !used.has(s.oldPath))
  if (safe.length > 0) {
    const { error } = await bucket().remove(safe.map((s) => s.oldPath))
    if (error) throw error
  }
  const left = new Set((await listFiles(userId)).map((f) => f.path))
  const remaining = log.filter((s) => left.has(s.oldPath))
  writeLog(userId, remaining)
  return { deleted: log.length - remaining.length, kept: remaining.length }
}
