import { describe, expect, it } from "vitest"
import { CLOSED, canGoNext, next, openAt, positionLabel, previous, visiblePages, type BookPosition } from "./navigation"

const PAGES = 8
/** aplica el mismo gesto varias veces */
const repeat = (times: number, step: (p: BookPosition) => BookPosition, from: BookPosition) =>
  Array.from({ length: times }).reduce<BookPosition>(step, from)

describe("pasar páginas con el álbum abierto a dos páginas", () => {
  const wide = { pages: PAGES, spread: true }

  it("abrir muestra la portadilla sola, a la derecha", () => {
    expect(visiblePages(next(CLOSED, wide), wide)).toEqual([0])
  })

  it("cada paso avanza dos páginas", () => {
    expect(visiblePages(repeat(2, (p) => next(p, wide), CLOSED), wide)).toEqual([1, 2])
    expect(visiblePages(repeat(3, (p) => next(p, wide), CLOSED), wide)).toEqual([3, 4])
  })

  it("termina en la última página y de ahí no pasa", () => {
    const end = repeat(5, (p) => next(p, wide), CLOSED)
    expect(visiblePages(end, wide)).toEqual([7])
    expect(canGoNext(end, wide)).toBe(false)
    expect(next(end, wide)).toEqual(end)
  })
})

describe("pasar páginas en un celular vertical", () => {
  const narrow = { pages: PAGES, spread: false }

  it("se ve una página a la vez y no se salta ninguna", () => {
    const seen = Array.from({ length: PAGES }, (_, i) => visiblePages(repeat(i + 1, (p) => next(p, narrow), CLOSED), narrow))
    expect(seen).toEqual([[0], [1], [2], [3], [4], [5], [6], [7]])
  })
})

describe("volver", () => {
  it.each([true, false])("desde la primera página se cierra el álbum (dos páginas: %s)", (spread) => {
    const book = { pages: PAGES, spread }
    expect(previous(openAt(0, book), book)).toEqual(CLOSED)
  })

  it("con el álbum cerrado no hace nada", () => {
    expect(previous(CLOSED, { pages: PAGES, spread: true })).toEqual(CLOSED)
  })

  it("deshace lo que hizo avanzar, a dos páginas", () => {
    const book = { pages: PAGES, spread: true }
    expect(visiblePages(previous(openAt(5, book), book), book)).toEqual([3, 4])
    expect(visiblePages(previous(openAt(1, book), book), book)).toEqual([0])
  })
})

it("si el álbum se encoge, no queda abierto en una página que ya no existe", () => {
  expect(openAt(12, { pages: PAGES, spread: false }).page).toBe(7)
})

it("al girar el celular se sigue viendo la página que se estaba mirando", () => {
  const position = openAt(4, { pages: PAGES, spread: false })
  expect(visiblePages(position, { pages: PAGES, spread: true })).toContain(4)
})

describe("texto de la posición", () => {
  const wide = { pages: PAGES, spread: true }
  it("nombra una o dos páginas, contando desde 1", () => {
    expect(positionLabel(CLOSED, wide, "es")).toBe("Álbum cerrado")
    expect(positionLabel(openAt(0, wide), wide, "es")).toBe("Página 1 de 8")
    expect(positionLabel(openAt(3, wide), wide, "es")).toBe("Páginas 4 y 5 de 8")
    expect(positionLabel(openAt(3, wide), { pages: PAGES, spread: false }, "es")).toBe("Página 4 de 8")
    expect(positionLabel(openAt(3, wide), wide, "en")).toBe("Pages 4 and 5 of 8")
  })
})
