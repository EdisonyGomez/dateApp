/** Qué fotos pegó la pareja desde la última vez que se abrió el álbum. */

import type { AlbumPhoto } from "./types"

const moment = (photo: AlbumPhoto) => Date.parse(photo.createdAt)

/** `lastSeen` = null la primera vez. */
export function unseenPhotos(photos: AlbumPhoto[], me: string, lastSeen: string | null): AlbumPhoto[] {
  const since = lastSeen ? Date.parse(lastSeen) : -Infinity
  return photos.filter((photo) => photo.createdBy !== me && moment(photo) > since)
}

/** Momento de la última foto que pegó la pareja, o null si no hay ninguna. */
export function latestFromPartner(photos: AlbumPhoto[], me: string): string | null {
  const theirs = photos.filter((photo) => photo.createdBy !== me)
  if (theirs.length === 0) return null
  return theirs.reduce((latest, photo) => (moment(photo) > moment(latest) ? photo : latest)).createdAt
}
