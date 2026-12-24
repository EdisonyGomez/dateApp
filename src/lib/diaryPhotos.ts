/**
 * ───────────────────────────────────────────────
 *  Fotos del diario — referencias y URLs firmadas
 * ───────────────────────────────────────────────
 *  El bucket es privado: `diary_entries.photos` guarda la RUTA del archivo
 *  (`<uid>/<uuid>.jpg`) y para mostrarlo se pide una URL firmada temporal.
 *  Las entradas antiguas guardan la URL pública completa y las escritas a mano
 *  un data URL; `toPhotoPath` entiende los tres formatos.
 */

import { supabase } from "@/lib/supabase"

export const DIARY_PHOTOS_BUCKET = "diary-photos"

const TTL_SECONDS = 24 * 60 * 60
/** margen para no entregar una URL a punto de vencer */
const MIN_REMAINING_MS = 60 * 60 * 1000
const CACHE_KEY = "diary-photo-urls"

type UrlCache = Record<string, { url: string; expiresAt: number }>

/** Ruta dentro del bucket, o null si la referencia no es un archivo nuestro (data URL, externa). */
export function toPhotoPath(ref: string): string | null {
  if (/^(data|blob):/i.test(ref)) return null
  if (!/^https?:/i.test(ref)) return ref
  const match = ref.match(/\/storage\/v1\/object\/(?:public|sign|authenticated)\/diary-photos\/([^?#]+)/)
  return match ? decodeURIComponent(match[1]) : null
}

/* ───────── caché de URLs firmadas ─────────
 * Persistida para que el navegador reutilice la misma URL (y su caché de imagen)
 * al reabrir la app; si no, cada apertura volvería a descargar las fotos. */

function readCache(): UrlCache {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY) ?? "{}")
  } catch {
    return {}
  }
}

function writeCache(cache: UrlCache) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(cache))
  } catch {
    /* sin almacenamiento → solo se pierde la reutilización */
  }
}

supabase.auth.onAuthStateChange((event) => {
  if (event !== "SIGNED_OUT") return
  try {
    localStorage.removeItem(CACHE_KEY)
  } catch {
    /* noop */
  }
})

/** Devuelve ruta → URL firmada. Las rutas sin acceso o inexistentes no aparecen. */
export async function signPhotoPaths(paths: string[], bucket = DIARY_PHOTOS_BUCKET): Promise<Record<string, string>> {
  const usable = (entry?: UrlCache[string]) => !!entry && entry.expiresAt - Date.now() > MIN_REMAINING_MS
  const cache = readCache()
  const signed: Record<string, string> = {}
  const missing: string[] = []
  for (const path of paths) {
    if (usable(cache[path])) signed[path] = cache[path].url
    else missing.push(path)
  }
  if (missing.length === 0) return signed

  const { data, error } = await supabase.storage.from(bucket).createSignedUrls(missing, TTL_SECONDS)
  if (error) throw error

  // se relee: otra tarjeta pudo escribir mientras esperábamos
  const next = Object.fromEntries(Object.entries(readCache()).filter(([, entry]) => usable(entry)))
  const expiresAt = Date.now() + TTL_SECONDS * 1000
  for (const item of data ?? []) {
    if (!item.path || item.error || !item.signedUrl) continue
    signed[item.path] = item.signedUrl
    next[item.path] = { url: item.signedUrl, expiresAt }
  }
  writeCache(next)
  return signed
}
