import { describe, expect, it } from "vitest"
import { gestureMessage as messageIn } from "./message.ts"

type News = Parameters<typeof messageIn>[0]
const gestureMessage = (news: Omit<News, "language">) => messageIn({ ...news, language: "es" })

describe("aviso de un gesto", () => {
  it("dice quién y qué mandó", () => {
    expect(gestureMessage({ author: "Beto", kind: "abrazo" }).title).toBe("Beto te mandó un abrazo")
    expect(gestureMessage({ author: "Beto", kind: "baile" }).title).toBe("Beto te invita a bailar")
  })

  it("el corazón nombra la carta", () => {
    const { title, body } = gestureMessage({ author: "Beto", kind: "corazon", letter: "Mar" })
    expect(title).toBe("A Beto le encantó tu carta")
    expect(body).toContain("Mar")
  })

  it("sin nombre todavía se entiende", () => {
    expect(gestureMessage({ author: "  ", kind: "beso" }).title).toBe("Tu pareja te mandó un beso")
    expect(gestureMessage({ author: "", kind: "corazon" }).title).toBe("A tu pareja le encantó tu carta")
  })

  it("llega en el idioma de quien lo recibe", () => {
    const inEnglish = (news: Omit<News, "language">) => messageIn({ ...news, language: "en" })
    expect(inEnglish({ author: "Beto", kind: "abrazo" })).toMatchObject({ title: "Beto sent you a hug", url: "/?tab=diary" })
    expect(inEnglish({ author: "", kind: "corazon", letter: "Mar" })).toMatchObject({
      title: "Your partner loved your letter",
      body: "“Mar”",
    })
  })

  it("varios del mismo tipo se reemplazan en vez de llenar la pantalla", () => {
    const [first, second] = [gestureMessage({ author: "Beto", kind: "beso" }), gestureMessage({ author: "Beto", kind: "beso" })]
    expect(first.tag).toBe(second.tag)
    expect(first.tag).not.toBe(gestureMessage({ author: "Beto", kind: "abrazo" }).tag)
  })

  it("rechaza un gesto que no existe", () => {
    expect(() => gestureMessage({ author: "Beto", kind: "toString" as never })).toThrow(RangeError)
  })
})
