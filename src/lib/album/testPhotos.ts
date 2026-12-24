import type { AlbumPhoto } from "./types"

/** Fábrica de fotos para las pruebas: cada una solo declara lo que le importa. */
export const photo = (over: Partial<AlbumPhoto> & { id: string }): AlbumPhoto => ({
  createdBy: "ana",
  createdAt: "2026-01-01T00:00:00Z",
  path: `ana/${over.id}.webp`,
  thumbPath: `ana/${over.id}-mini.webp`,
  width: 1200,
  height: 900,
  caption: "",
  takenOn: "2026-01-01",
  frame: "polaroid",
  sticker: null,
  ...over,
})

export const photos = (count: number) =>
  Array.from({ length: count }, (_, i) => photo({ id: `f${i + 1}`, takenOn: `2026-01-${String(i + 1).padStart(2, "0")}` }))
