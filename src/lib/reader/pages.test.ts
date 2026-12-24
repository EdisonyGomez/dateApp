import { describe, expect, it } from "vitest"
import { bookOf, paginate, slicesOf, type Page } from "./pages"

/** una hoja de juguete: cabe hasta cierto número de letras */
const upTo = (max: number) => (chunk: string) => chunk.length <= max
const words = (count: number) => Array.from({ length: count }, (_, i) => `palabra${i}`).join(" ")

describe("paginate: la carta repartida según lo que cabe", () => {
  it("lo que cabe entero queda en una página", () => {
    expect(paginate("Hola, amor", upTo(100))).toEqual([{ text: "Hola, amor", at: 0 }])
  })
  it("parte entre palabras y no pierde ninguna", () => {
    const text = words(300)
    const pages = paginate(text, upTo(120))
    expect(pages.length).toBeGreaterThan(20)
    expect(pages.every((page) => page.text.length <= 120)).toBe(true)
    expect(pages.map((page) => page.text).join(" ")).toBe(text)
  })
  it("aprovecha la hoja: los párrafos cortos van seguidos", () => {
    expect(paginate("Uno\n\nDos\n\nTres", upTo(100)).map((page) => page.text)).toEqual(["Uno\n\nDos\n\nTres"])
  })
  it("ninguna página empieza con renglones en blanco", () => {
    expect(paginate("Uno dos\n\n\nTres", upTo(8)).map((page) => page.text)).toEqual(["Uno dos", "Tres"])
  })
  it("recuerda desde qué letra empieza cada página", () => {
    const text = "Uno dos tres cuatro"
    for (const { text: chunk, at } of paginate(text, upTo(8))) expect(text.slice(at, at + chunk.length)).toBe(chunk)
  })
  it("una palabra más larga que la hoja se parte sin romper un emoji", () => {
    const pages = paginate("💕💕💕💕💕", upTo(4))
    expect(pages.map((page) => page.text).join("")).toBe("💕💕💕💕💕")
    expect(pages.every((page) => /^(💕)+$/u.test(page.text))).toBe(true)
  })
  it("si no cabe ni una letra, avanza igual", () => {
    expect(paginate("abc", () => false).map((page) => page.text)).toEqual(["a", "b", "c"])
  })
  it("la primera página puede tener menos sitio", () => {
    const pages = paginate(words(30), (chunk, page) => chunk.length <= (page === 0 ? 20 : 60))
    expect(pages[0].text.length).toBeLessThanOrEqual(20)
    expect(pages[1].text.length).toBeGreaterThan(20)
  })
  it("sin texto no hay páginas", () => expect(paginate(" \n ", upTo(9))).toEqual([]))
})

describe("slicesOf: una hoja escrita a mano puede traer varias, una debajo de otra", () => {
  it("una foto normal es una sola", () => {
    expect(slicesOf(1200, 900)).toBe(1)
    expect(slicesOf(900, 1600)).toBe(1)
  })
  it("tres hojas pegadas son tres", () => expect(slicesOf(1000, 3900)).toBe(3))
})

describe("bookOf: qué trae el libro y en qué orden", () => {
  const kinds = (pages: Page[]) => pages.map((page) => page.kind)
  const photo = (width: number, height: number, drawn = false) => ({ src: "x", width, height, drawn })

  it("portada interior, texto, fotos y cierre", () => {
    const pages = bookOf([{ text: "Hola", at: 0 }], [photo(4, 3), photo(3, 4)])
    expect(kinds(pages)).toEqual(["title", "text", "photo", "photo", "end"])
  })
  it("cada hoja de un dibujo largo es una página", () => {
    const pages = bookOf([], [photo(1000, 2600, true)])
    expect(pages.filter((page) => page.kind === "photo")).toMatchObject([
      { photo: 0, slice: 0, slices: 2 },
      { photo: 0, slice: 1, slices: 2 },
    ])
  })
  it("los lugares van siempre hacia adelante, para poder volver a encontrarlos", () => {
    const places = bookOf([{ text: "a", at: 0 }, { text: "b", at: 40 }], [photo(4, 3), photo(1, 5)]).map((page) => page.at)
    expect(places).toEqual([...places].sort((a, b) => a - b))
    expect(new Set(places).size).toBe(places.length)
  })
})
