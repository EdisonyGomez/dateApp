import { describe, expect, it } from "vitest"
import { blankDraft, draftOf, isBlank, missingText, sheetToPhoto, strayPhotos, toLetterFields, type Draft } from "./draft"
import { HANDWRITING, UNTITLED } from "./letters"

const draft = (fields: Partial<Draft> = {}): Draft => ({ ...blankDraft("2026-07-20"), ...fields })
const saved = {
  id: "1",
  userId: "ana",
  date: "2026-07-01",
  title: "Mar",
  content: "Fuimos",
  mood: "coqueto",
  isPrivate: true,
  photos: ["ana/1.jpg"],
}

describe("borrador de una carta", () => {
  it("empieza vacío y con la fecha de hoy", () => {
    expect(draft().date).toBe("2026-07-20")
    expect(isBlank(draft())).toBe(true)
  })

  it.each([{ title: "Hola" }, { text: "Hola" }, { photos: ["ana/1.jpg"] }, { drawing: "data:image/png;base64,AA" }])(
    "con %j ya hay algo que perder",
    (fields) => {
      expect(isBlank(draft(fields))).toBe(false)
    },
  )

  it("cambiar solo el ánimo o la fecha no cuenta como empezada", () => {
    expect(isBlank(draft({ mood: "sad", date: "2026-07-01" }))).toBe(true)
  })
})

describe("qué se guarda", () => {
  it("limpia los espacios y pone un título si falta", () => {
    expect(toLetterFields(draft({ title: "  ", text: " Hola \n" }))).toMatchObject({
      title: "Sin título",
      content: "Hola",
      photos: [],
    })
  })

  it("lo dibujado se guarda como una foto más", () => {
    const fields = toLetterFields(draft({ mode: "mano", drawing: "data:image/png;base64,AA", photos: ["ana/1.jpg"] }))
    expect(fields.content).toBe(HANDWRITING)
    expect(fields.photos).toEqual(["ana/1.jpg", "data:image/png;base64,AA"])
  })

  it("el dibujo se descarta si al final se escribió con teclado", () => {
    expect(toLetterFields(draft({ mode: "texto", text: "Hola", drawing: "data:image/png;base64,AA" })).photos).toEqual([])
  })
})

describe("editar", () => {
  it("trae todo lo que tenía la carta", () => {
    expect(draftOf(saved)).toMatchObject({
      mode: "texto",
      title: "Mar",
      text: "Fuimos",
      mood: "coqueto",
      isPrivate: true,
      date: "2026-07-01",
      photos: ["ana/1.jpg"],
    })
  })

  it("si no tenía título, el campo aparece vacío", () => {
    expect(draftOf({ ...saved, title: UNTITLED }).title).toBe("")
  })

  it("una carta a mano no muestra la marca interna y se puede guardar sin volver a dibujar", () => {
    const handwritten = draftOf({ ...saved, content: HANDWRITING, photos: ["data:image/png;base64,AA"] })
    expect(handwritten).toMatchObject({ mode: "mano", text: "" })
    expect(missingText(handwritten)).toBe(false)
    expect(toLetterFields(handwritten)).toMatchObject({ content: HANDWRITING, photos: ["data:image/png;base64,AA"] })
  })
})

describe("missingText", () => {
  it("hace falta texto, o un dibujo si es a mano", () => {
    expect(missingText(draft({ title: "Solo título" }))).toBe(true)
    expect(missingText(draft({ text: "Hola" }))).toBe(false)
    expect(missingText(draft({ mode: "mano", text: "Hola" }))).toBe(true)
    expect(missingText(draft({ mode: "mano", drawing: "data:image/png;base64,AA" }))).toBe(false)
  })
})

it("strayPhotos: al descartar solo se borran archivos que la carta guardada no usa", () => {
  expect(strayPhotos(draft({ photos: ["ana/1.jpg", "ana/2.jpg"] }), saved)).toEqual(["ana/2.jpg"])
  expect(strayPhotos(draft({ photos: ["ana/2.jpg"] }), null)).toEqual(["ana/2.jpg"])
})

describe("sheetToPhoto", () => {
  it("al dejar la hoja, lo dibujado queda como una foto y la hoja siguiente empieza en blanco", () => {
    const left = { ...draft(), ...sheetToPhoto(draft({ drawing: "data:image/png;base64,AA", photos: ["ana/1.jpg"] })) }
    expect(left.photos).toEqual(["ana/1.jpg", "data:image/png;base64,AA"])
    expect(left.drawing).toBe("")
  })

  it("si no se dibujó nada, no cambia nada", () => {
    expect(sheetToPhoto(draft({ photos: ["ana/1.jpg"] }))).toEqual({})
  })
})
