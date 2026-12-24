/**
 * ───────────────────────────────────────────────
 *  Juntitos — vocabulario del álbum compartido
 * ───────────────────────────────────────────────
 */

export const FRAMES = ["polaroid", "ondas", "corazon", "estampilla"] as const
export type Frame = (typeof FRAMES)[number]

export const STICKERS = ["mono", "corazon", "fresa", "cereza", "flor", "estrella", "nube"] as const
export type Sticker = (typeof STICKERS)[number]

export const COVER_COLORS = ["mantequilla", "fresa", "lavanda", "cielo", "pistacho"] as const
export type CoverColor = (typeof COVER_COLORS)[number]

export const TITLE_MAX = 24
export const CAPTION_MAX = 80
/** fotos que se pueden pegar de una sola vez */
export const BATCH_MAX = 20

export interface Album {
  id: string
  title: string
  coverColor: CoverColor
  /** foto de la ventana de la tapa; null = la primera del álbum */
  coverPhotoId: string | null
}

export interface AlbumPhoto {
  id: string
  createdBy: string
  createdAt: string
  /** rutas dentro del bucket privado */
  path: string
  thumbPath: string
  width: number
  height: number
  caption: string
  /** día en que se tomó, YYYY-MM-DD */
  takenOn: string
  frame: Frame
  sticker: Sticker | null
}
