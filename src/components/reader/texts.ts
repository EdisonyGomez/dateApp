/** Los textos del libro donde se lee una carta. */

import { defineTexts } from "@/lib/i18n"

export const readerTexts = defineTexts({
  es: {
    cover: "Portada",
    page: (page: number, total: number) => `Página ${page} de ${total}`,
    pages: (first: number, second: number, total: number) => `Páginas ${first} y ${second} de ${total}`,
    previous: "Página anterior",
    next: "Página siguiente",
    close: "Cerrar el libro",
    forYou: "Para ti",
    forName: (name: string) => `Para ${name}`,
    forMe: "Solo para mí",
    from: (name: string) => `De ${name}`,
    photo: (number: number, total: number) => `Foto ${number} de ${total}`,
    drawing: (sheet: number, total: number) => `Escrito a mano, hoja ${sheet} de ${total}`,
    photoMissing: "No se pudo abrir esta foto. Cierra el libro y vuelve a intentarlo.",
    love: "Me encanta",
    loved: "Te encantó",
  },
  en: {
    cover: "Cover",
    page: (page, total) => `Page ${page} of ${total}`,
    pages: (first, second, total) => `Pages ${first} and ${second} of ${total}`,
    previous: "Previous page",
    next: "Next page",
    close: "Close the book",
    forYou: "For you",
    forName: (name) => `For ${name}`,
    forMe: "Just for me",
    from: (name) => `From ${name}`,
    photo: (number, total) => `Photo ${number} of ${total}`,
    drawing: (sheet, total) => `Handwritten, sheet ${sheet} of ${total}`,
    photoMissing: "This photo couldn’t be opened. Close the book and try again.",
    love: "Love it",
    loved: "You loved it",
  },
})
