/**
 * El álbum de la pareja: datos, cambios en vivo y todo lo que se le puede hacer.
 */

import { useCallback, useEffect, useMemo } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import {
  decoratePhoto,
  listPhotos,
  openAlbum,
  partnerPush,
  PartnerNotLinkedBack,
  photoFiles,
  photoRecords,
  updateAlbum,
  type AlbumChange,
  type PhotoChange,
} from "@/lib/album/supabaseAlbum"
import type { Album, AlbumPhoto } from "@/lib/album/types"
import { pastePhotos, takeOutPhoto, type PhotoDraft } from "@/lib/album/usecases"
import { supabase } from "@/lib/supabase"

/** una tanda llega foto por foto: se espera a que termine para pedir la lista una vez */
const SETTLE_MS = 500
const NO_PHOTOS: AlbumPhoto[] = []

/** el tiempo real no guarda lo que pasó con la app cerrada: al volver se pregunta */
const ALWAYS_FRESH = { refetchOnMount: "always", refetchOnWindowFocus: "always", refetchOnReconnect: "always" } as const

interface PasteOptions {
  onProgress(done: number): void
  /** ruta → archivo, para dibujarlo sin volver a descargarlo */
  onUploaded(path: string, file: File): void
  /** justo antes de que las fotos aparezcan en el álbum; `complete` = no falló ninguna */
  onPasted(photos: AlbumPhoto[], complete: boolean): void
}

export function useAlbum(me: string, partner: string) {
  const queryClient = useQueryClient()
  const albumKey = useMemo(() => ["album", me, partner], [me, partner])
  const albumQuery = useQuery({
    queryKey: albumKey,
    queryFn: () => openAlbum(me, partner),
    retry: (failures, error) => failures < 2 && !(error instanceof PartnerNotLinkedBack),
    ...ALWAYS_FRESH,
  })
  const albumId = albumQuery.data?.id
  const photosKey = useMemo(() => ["album_photos", albumId], [albumId])
  const photosQuery = useQuery({
    queryKey: photosKey,
    queryFn: () => listPhotos(albumId!),
    enabled: !!albumId,
    retry: 2,
    ...ALWAYS_FRESH,
  })
  const photos = photosQuery.data ?? NO_PHOTOS

  /* ───────── en vivo ───────── */

  useEffect(() => {
    if (!albumId) return
    let timer: ReturnType<typeof setTimeout> | undefined
    const refreshPhotos = () => {
      clearTimeout(timer)
      timer = setTimeout(() => void queryClient.invalidateQueries({ queryKey: photosKey }), SETTLE_MS)
    }
    const channel = supabase
      .channel(`album-${albumId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "album_photos" }, refreshPhotos)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "albums" }, () => {
        void queryClient.invalidateQueries({ queryKey: albumKey })
      })
      .subscribe()
    return () => {
      clearTimeout(timer)
      void supabase.removeChannel(channel)
    }
  }, [albumId, albumKey, photosKey, queryClient])

  /* ───────── cambios ───────── */

  const setPhotos = useCallback(
    (change: (photos: AlbumPhoto[]) => AlbumPhoto[]) =>
      queryClient.setQueryData<AlbumPhoto[]>(photosKey, (current = NO_PHOTOS) => change(current)),
    [photosKey, queryClient],
  )

  /** Devuelve las que no se pudieron subir. */
  const paste = async (drafts: PhotoDraft[], { onProgress, onUploaded, onPasted }: PasteOptions): Promise<PhotoDraft[]> => {
    const files = photoFiles(me)
    const upload = async (file: File) => {
      const path = await files.upload(file)
      onUploaded(path, file)
      return path
    }
    const { pasted, failed } = await pastePhotos(
      drafts,
      { alreadyInAlbum: photos.length, onProgress },
      { files: { ...files, upload }, records: photoRecords(albumId!), partner: partnerPush },
    )
    if (pasted.length) {
      onPasted(pasted, failed.length === 0)
      const ids = new Set(pasted.map((photo) => photo.id))
      setPhotos((current) => [...current.filter((photo) => !ids.has(photo.id)), ...pasted])
    }
    return failed
  }

  const decorate = async (id: string, change: PhotoChange) => {
    const updated = await decoratePhoto(id, change)
    setPhotos((current) => current.map((photo) => (photo.id === id ? updated : photo)))
  }

  const takeOut = async (photo: AlbumPhoto) => {
    await takeOutPhoto(photo, { files: photoFiles(me), records: photoRecords(albumId!) })
    setPhotos((current) => current.filter(({ id }) => id !== photo.id))
  }

  const dress = async (change: AlbumChange) => {
    const updated = await updateAlbum(albumId!, change)
    queryClient.setQueryData<Album>(albumKey, updated)
  }

  return {
    album: albumQuery.data,
    photos,
    photosLoaded: photosQuery.isSuccess,
    error: albumQuery.error ?? (photosQuery.data ? null : photosQuery.error),
    retry: () => void (albumQuery.data ? photosQuery.refetch() : albumQuery.refetch()),
    paste,
    decorate,
    takeOut,
    dress,
  }
}

export type AlbumActions = ReturnType<typeof useAlbum>
