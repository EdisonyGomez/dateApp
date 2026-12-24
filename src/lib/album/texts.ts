/** Cómo se llaman las cosas del álbum y las frases que dependen de cantidades. */

import { defineTexts } from "@/lib/i18n"
import type { CoverColor, Frame, Sticker } from "./types"

interface AlbumWords {
  covers: Record<CoverColor, string>
  frames: Record<Frame, string>
  stickers: Record<Sticker, string>
  ready: string
  since(count: number, month: string): string
  photoFrom(day: string): string
  paste(count: number): string
  partnerPasted(name: string | undefined, count: number): string
  unreadable(names: string[]): string
  noneUploaded(failed: number): string
  someUploaded(failed: number): string
  closed: string
  position(pages: number[], total: number): string
  /** en el hueco de la próxima foto */
  invite(isFirst: boolean): string
}

const photosEs = (count: number) => (count === 1 ? "1 foto" : `${count} fotos`)
const photosEn = (count: number) => (count === 1 ? "1 photo" : `${count} photos`)

export const albumWords = defineTexts<AlbumWords>({
  es: {
    covers: { mantequilla: "Mantequilla", fresa: "Fresa", lavanda: "Lavanda", cielo: "Cielo", pistacho: "Pistacho" },
    frames: { polaroid: "Polaroid", ondas: "Ondas", corazon: "Corazón", estampilla: "Estampilla" },
    stickers: {
      mono: "Moño",
      corazon: "Corazón",
      fresa: "Fresa",
      cereza: "Cereza",
      flor: "Flor",
      estrella: "Estrella",
      nube: "Nube",
    },
    ready: "Listo para la primera foto",
    since: (count, month) => `${photosEs(count)}, desde ${month}`,
    photoFrom: (day) => `Foto del ${day}`,
    paste: (count) => `Pegar ${photosEs(count)}`,
    partnerPasted: (name, count) => `${name || "Tu pareja"} pegó ${count === 1 ? "una foto" : photosEs(count)}`,
    unreadable: (names) =>
      names.length === 1
        ? `“${names[0]}” no se pudo abrir. Guárdala como JPG y prueba de nuevo.`
        : `${names.length} fotos no se pudieron abrir. Guárdalas como JPG y prueba de nuevo.`,
    noneUploaded: (failed) =>
      `${failed === 1 ? "La foto no se pudo" : "Las fotos no se pudieron"} subir. Revisa tu conexión e inténtalo de nuevo.`,
    someUploaded: (failed) =>
      `${failed === 1 ? "Una foto no se pudo" : `${failed} fotos no se pudieron`} subir. Las demás ya están en el álbum.`,
    closed: "Álbum cerrado",
    position: (pages, total) => `${pages.length > 1 ? "Páginas" : "Página"} ${pages.join(" y ")} de ${total}`,
    invite: (isFirst) => (isFirst ? "Aquí va la primera" : "Aquí va la próxima"),
  },
  en: {
    covers: { mantequilla: "Butter", fresa: "Strawberry", lavanda: "Lavender", cielo: "Sky", pistacho: "Pistachio" },
    frames: { polaroid: "Polaroid", ondas: "Waves", corazon: "Heart", estampilla: "Stamp" },
    stickers: {
      mono: "Bow",
      corazon: "Heart",
      fresa: "Strawberry",
      cereza: "Cherry",
      flor: "Flower",
      estrella: "Star",
      nube: "Cloud",
    },
    ready: "Ready for the first photo",
    since: (count, month) => `${photosEn(count)}, since ${month}`,
    photoFrom: (day) => `Photo from ${day}`,
    paste: (count) => `Paste ${photosEn(count)}`,
    partnerPasted: (name, count) => `${name || "Your partner"} pasted ${count === 1 ? "a photo" : photosEn(count)}`,
    unreadable: (names) =>
      names.length === 1
        ? `“${names[0]}” couldn’t be opened. Save it as a JPG and try again.`
        : `${names.length} photos couldn’t be opened. Save them as JPG and try again.`,
    noneUploaded: (failed) =>
      `The ${failed === 1 ? "photo" : "photos"} couldn’t be uploaded. Check your connection and try again.`,
    someUploaded: (failed) =>
      `${failed === 1 ? "One photo" : `${failed} photos`} couldn’t be uploaded. The rest are already in the album.`,
    closed: "Album closed",
    position: (pages, total) => `${pages.length > 1 ? "Pages" : "Page"} ${pages.join(" and ")} of ${total}`,
    invite: (isFirst) => (isFirst ? "The first one goes here" : "The next one goes here"),
  },
})
