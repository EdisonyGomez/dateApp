/** El álbum guardado en Supabase: filas, archivos y aviso a la pareja. */

import { signPhotoPaths } from "@/lib/diaryPhotos"
import { supabase } from "@/lib/supabase"
import type { Album, AlbumPhoto } from "./types"
import type { NewAlbumPhoto, PartnerNotifier, PhotoFiles, PhotoRecords } from "./usecases"

export const ALBUM_BUCKET = "album-photos"
const ONE_YEAR = "31536000"

const UNIQUE_VIOLATION = "23505"
const NOT_ALLOWED = "42501"

/** La base solo abre el álbum si los dos se vincularon entre sí. */
export class PartnerNotLinkedBack extends Error {}

/* ───────── filas ───────── */

interface AlbumRow {
  id: string
  title: string
  cover_color: Album["coverColor"]
  cover_photo_id: string | null
}
const ALBUM_COLUMNS = "id, title, cover_color, cover_photo_id"
const toAlbum = (row: AlbumRow): Album => ({
  id: row.id,
  title: row.title,
  coverColor: row.cover_color,
  coverPhotoId: row.cover_photo_id,
})

interface PhotoRow {
  id: string
  created_by: string
  created_at: string
  path: string
  thumb_path: string
  width: number
  height: number
  caption: string
  taken_on: string
  frame: AlbumPhoto["frame"]
  sticker: AlbumPhoto["sticker"]
}
const PHOTO_COLUMNS = "id, created_by, created_at, path, thumb_path, width, height, caption, taken_on, frame, sticker"
const toPhoto = (row: PhotoRow): AlbumPhoto => ({
  id: row.id,
  createdBy: row.created_by,
  createdAt: row.created_at,
  path: row.path,
  thumbPath: row.thumb_path,
  width: row.width,
  height: row.height,
  caption: row.caption,
  takenOn: row.taken_on,
  frame: row.frame,
  sticker: row.sticker,
})

/* ───────── álbum ───────── */

/** El álbum de la pareja; la primera vez lo crea. */
export async function openAlbum(me: string, partner: string): Promise<Album> {
  const [userA, userB] = [me, partner].sort()
  const find = async () => {
    const { data, error } = await supabase
      .from("albums")
      .select(ALBUM_COLUMNS)
      .eq("user_a", userA)
      .eq("user_b", userB)
      .maybeSingle<AlbumRow>()
    if (error) throw error
    return data
  }

  const existing = await find()
  if (existing) return toAlbum(existing)

  const { error } = await supabase.from("albums").insert({ user_a: userA, user_b: userB })
  if (error?.code === NOT_ALLOWED) throw new PartnerNotLinkedBack()
  // si los dos lo abren a la vez gana el primero; el otro usa ese mismo
  if (error && error.code !== UNIQUE_VIOLATION) throw error
  const created = await find()
  if (!created) throw new PartnerNotLinkedBack()
  return toAlbum(created)
}

export type AlbumChange = Partial<Pick<Album, "title" | "coverColor" | "coverPhotoId">>

export async function updateAlbum(id: string, change: AlbumChange): Promise<Album> {
  const { data, error } = await supabase
    .from("albums")
    .update({ title: change.title, cover_color: change.coverColor, cover_photo_id: change.coverPhotoId })
    .eq("id", id)
    .select(ALBUM_COLUMNS)
    .single<AlbumRow>()
  if (error) throw error
  return toAlbum(data)
}

/* ───────── fotos ───────── */

export async function listPhotos(albumId: string): Promise<AlbumPhoto[]> {
  const { data, error } = await supabase
    .from("album_photos")
    .select(PHOTO_COLUMNS)
    .eq("album_id", albumId)
    .order("taken_on")
    .returns<PhotoRow[]>()
  if (error) throw error
  return data.map(toPhoto)
}

export type PhotoChange = Pick<AlbumPhoto, "caption" | "takenOn" | "frame" | "sticker">

export async function decoratePhoto(id: string, change: PhotoChange): Promise<AlbumPhoto> {
  const { data, error } = await supabase
    .from("album_photos")
    .update({ caption: change.caption, taken_on: change.takenOn, frame: change.frame, sticker: change.sticker })
    .eq("id", id)
    .select(PHOTO_COLUMNS)
    .single<PhotoRow>()
  if (error) throw error
  return toPhoto(data)
}

export const photoRecords = (albumId: string): PhotoRecords => ({
  async addPhotos(rows: NewAlbumPhoto[]) {
    const { data, error } = await supabase
      .from("album_photos")
      .insert(
        rows.map((row) => ({
          album_id: albumId,
          path: row.path,
          thumb_path: row.thumbPath,
          width: row.width,
          height: row.height,
          caption: row.caption,
          taken_on: row.takenOn,
          frame: row.frame,
          sticker: row.sticker,
        })),
      )
      .select(PHOTO_COLUMNS)
      .returns<PhotoRow[]>()
    if (error) throw error
    return data.map(toPhoto)
  },

  async removePhoto(id) {
    const { data, error } = await supabase.from("album_photos").delete().eq("id", id).select("id")
    if (error) throw error
    // sin permiso, la base no da error: simplemente no borra nada
    if (data.length === 0) throw new Error("La foto no se pudo quitar")
  },
})

/* ───────── archivos ───────── */

export const photoFiles = (userId: string): PhotoFiles => ({
  async upload(file) {
    const extension = file.type === "image/webp" ? "webp" : "jpg"
    const path = `${userId}/${crypto.randomUUID()}.${extension}`
    // cada archivo tiene nombre propio y no cambia nunca: se puede guardar en caché
    const { error } = await supabase.storage.from(ALBUM_BUCKET).upload(path, file, { cacheControl: ONE_YEAR })
    if (error) throw error
    return path
  },

  async remove(paths) {
    const { error } = await supabase.storage.from(ALBUM_BUCKET).remove(paths)
    // la foto ya no está en el álbum; un archivo suelto no le importa a nadie
    if (error) console.error("Quedaron archivos sin borrar:", error)
  },
})

export const signAlbumPaths = (paths: string[]) => signPhotoPaths(paths, ALBUM_BUCKET)

/* ───────── aviso ───────── */

export const partnerPush: PartnerNotifier = {
  async photosPasted(count) {
    const { error } = await supabase.functions.invoke("notify-album", { body: { count } })
    if (error) throw error
  },
}
