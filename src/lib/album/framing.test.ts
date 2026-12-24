import { describe, expect, it } from "vitest"
import { COVER, frameBook, roomBeside, showsSpread, visibleArea, type Viewport } from "./framing"

/** tamaño real del escenario del álbum en cada pantalla */
const SCREENS: Record<string, Viewport> = {
  "celular pequeño": { width: 304, height: 420 },
  "celular": { width: 374, height: 516 },
  "celular acostado": { width: 828, height: 370 },
  "celular pequeño acostado": { width: 651, height: 355 },
  "plegable abierto": { width: 624, height: 499 },
  "tableta vertical": { width: 752, height: 601 },
  "portátil": { width: 1360, height: 582 },
  "monitor grande": { width: 1360, height: 795 },
}

describe("una o dos páginas", () => {
  it.each(["celular pequeño", "celular"])("%s: una página, para que las fotos no queden diminutas", (name) => {
    expect(showsSpread(SCREENS[name])).toBe(false)
  })

  it.each(["celular acostado", "celular pequeño acostado", "plegable abierto", "tableta vertical", "portátil", "monitor grande"])(
    "%s: el álbum abierto a dos páginas",
    (name) => {
      expect(showsSpread(SCREENS[name])).toBe(true)
    },
  )
})

describe.each(Object.entries(SCREENS))("encuadre en %s", (_name, viewport) => {
  it("cerrado, la tapa cabe entera y centrada", () => {
    const camera = frameBook(viewport, { opened: 0, page: 0 })
    const area = visibleArea(viewport, camera.distance)
    expect(area.height).toBeGreaterThan(COVER.height)
    expect(area.width).toBeGreaterThan(COVER.width)
    expect(camera.x).toBeCloseTo(COVER.width / 2)
  })

  it("abierto, cabe todo lo que se está mirando", () => {
    const camera = frameBook(viewport, { opened: 1, page: 1 })
    const area = visibleArea(viewport, camera.distance)
    const facing = showsSpread(viewport) ? 2 : 1
    expect(area.height).toBeGreaterThan(COVER.height)
    expect(area.width).toBeGreaterThan(COVER.width * facing)
  })
})

describe("a qué página mira la cámara", () => {
  it("con una sola página se mueve hacia la que toca: impares a la izquierda, pares a la derecha", () => {
    expect(frameBook(SCREENS["celular"], { opened: 1, page: 3 }).x).toBeLessThan(0)
    expect(frameBook(SCREENS["celular"], { opened: 1, page: 4 }).x).toBeGreaterThan(0)
  })

  it("con dos páginas se queda en el lomo", () => {
    expect(frameBook(SCREENS["portátil"], { opened: 1, page: 3 }).x).toBe(0)
  })
})

describe("qué cabe a los lados del álbum abierto sin taparlo", () => {
  it.each([
    ["celular pequeño", "nothing"],
    ["celular", "nothing"],
    ["plegable abierto", "nothing"],
    ["tableta vertical", "nothing"],
    ["celular pequeño acostado", "arrows"],
    ["celular acostado", "everything"],
    ["portátil", "everything"],
    ["monitor grande", "everything"],
  ])("%s: %s", (name, fits) => {
    expect(roomBeside(SCREENS[name])).toBe(fits)
  })
})
