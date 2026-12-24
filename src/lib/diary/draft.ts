/** Una carta mientras se escribe. */

import { HANDWRITING, UNTITLED, isHandwritten, type Letter } from "./letters"

export interface Draft {
  mode: "texto" | "mano"
  mood: string
  title: string
  text: string
  /** imagen de lo escrito a mano; "" = nada nuevo */
  drawing: string
  photos: string[]
  date: string
  isPrivate: boolean
}

type SavedLetter = Pick<Letter, "title" | "content" | "mood" | "isPrivate" | "date" | "photos">

export const blankDraft = (today: string): Draft => ({
  mode: "texto",
  mood: "happy",
  title: "",
  text: "",
  drawing: "",
  photos: [],
  date: today,
  isPrivate: false,
})

export const draftOf = (letter: SavedLetter): Draft => ({
  mode: isHandwritten(letter) ? "mano" : "texto",
  mood: letter.mood,
  title: letter.title === UNTITLED ? "" : letter.title,
  text: isHandwritten(letter) ? "" : letter.content,
  drawing: "",
  photos: [...(letter.photos ?? [])],
  date: letter.date,
  isPrivate: !!letter.isPrivate,
})

export const isBlank = ({ title, text, drawing, photos }: Draft): boolean =>
  !title.trim() && !text.trim() && !drawing && photos.length === 0

const isDrawing = (photo: string) => photo.startsWith("data:")

export const missingText = ({ mode, text, drawing, photos }: Draft): boolean =>
  mode === "texto" ? !text.trim() : !drawing && !photos.some(isDrawing)

export const toLetterFields = ({ mode, mood, title, text, drawing, photos, date, isPrivate }: Draft) => ({
  title: title.trim() || UNTITLED,
  content: mode === "mano" ? HANDWRITING : text.trim(),
  mood,
  isPrivate,
  date,
  photos: mode === "mano" && drawing ? [...photos, drawing] : photos,
})

/** La hoja a mano se borra al salir de ella: lo dibujado se conserva como foto de la carta. */
export const sheetToPhoto = ({ drawing, photos }: Draft): Partial<Draft> =>
  drawing ? { photos: [...photos, drawing], drawing: "" } : {}

/** Fotos ya subidas que quedarían sueltas si este borrador se descarta. */
export const strayPhotos = (draft: Pick<Draft, "photos">, saved: Pick<Letter, "photos"> | null): string[] =>
  draft.photos.filter((photo) => !saved?.photos?.includes(photo))
