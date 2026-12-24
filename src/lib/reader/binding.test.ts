import { describe, expect, it } from "vitest"
import { bookSize, lastSpread, lookAt, shownPages, spreadWith } from "./binding"

describe("con dos páginas a la vista", () => {
  // tapa | guarda, 0 | 1, 2 | 3, 4 | contratapa
  it("cerrado se ve la tapa", () => {
    expect(lookAt(0, 5, 2)).toEqual({ left: null, right: "cover" })
  })
  it("al abrir, la guarda queda frente a la primera página", () => {
    expect(lookAt(1, 5, 2)).toEqual({ left: "endpaper", right: 0 })
  })
  it("después van de dos en dos", () => expect(lookAt(2, 5, 2)).toEqual({ left: 1, right: 2 }))
  it("si la última cae a la izquierda, a la derecha queda la guarda", () => {
    expect(lastSpread(4, 2)).toBe(3)
    expect(lookAt(3, 4, 2)).toEqual({ left: 3, right: "endpaper" })
  })
  it("si cae a la derecha, el libro termina ahí", () => {
    expect(lastSpread(5, 2)).toBe(3)
    expect(lookAt(3, 5, 2)).toEqual({ left: 3, right: 4 })
  })
})

describe("con una página a la vista", () => {
  it("cada hoja lleva una página y el reverso en blanco", () => {
    expect(lookAt(0, 3, 1)).toEqual({ left: null, right: "cover" })
    expect(lookAt(1, 3, 1)).toEqual({ left: "endpaper", right: 0 })
    expect(lookAt(3, 3, 1)).toEqual({ left: "blank", right: 2 })
    expect(lastSpread(3, 1)).toBe(3)
  })
})

it.each([1, 2] as const)("con %i a la vista se llega a todas las páginas, una sola vez y en orden", (perView) => {
  for (const count of [2, 3, 4, 9]) {
    const seen: number[] = []
    for (let spread = 0; spread <= lastSpread(count, perView); spread++) seen.push(...shownPages(spread, count, perView))
    expect(seen).toEqual(Array.from({ length: count }, (_, i) => i))
  }
})

describe("spreadWith: volver al mismo lugar cuando cambia el tamaño", () => {
  const places = [-1, 0, 100, 200, 300]
  it("encuentra la página que contiene esa letra", () => {
    expect(spreadWith(150, places, 1)).toBe(3)
    expect(spreadWith(150, places, 2)).toBe(2)
  })
  it("un lugar exacto", () => expect(spreadWith(-1, places, 2)).toBe(1))
})

describe("bookSize", () => {
  const spread = (width: number, height: number) => {
    const { page, tall, perView } = bookSize(width, height)
    return { page, tall, perView }
  }
  it("en un celular de pie hay una página, y cabe", () => {
    const { page, tall, perView } = spread(390, 700)
    expect(perView).toBe(1)
    expect(page).toBeLessThanOrEqual(390 - 24)
    expect(page).toBeGreaterThan(330)
    expect(tall).toBeLessThanOrEqual(700)
  })
  it("en escritorio y en un celular acostado hay dos", () => {
    expect(spread(1280, 660).perView).toBe(2)
    expect(spread(844, 320).perView).toBe(2)
  })
  it.each([
    [320, 500],
    [390, 700],
    [768, 900],
    [844, 320],
    [1024, 640],
    [1920, 960],
  ])("a %i×%i no se sale y la hoja tiene forma de hoja", (width, height) => {
    const { page, tall, perView } = spread(width, height)
    expect(page * perView).toBeLessThanOrEqual(width - 24)
    expect(tall).toBeLessThanOrEqual(height)
    expect(tall / page).toBeGreaterThanOrEqual(1.19)
    expect(tall / page).toBeLessThanOrEqual(1.46)
  })
})
