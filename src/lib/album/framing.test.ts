import { describe, expect, it } from "vitest"
import { COVER, frameBook, showsSpread, visibleArea, type Viewport } from "./framing"

/** tamaño del escenario del álbum en pantallas reales */
const SCREENS: Record<string, Viewport> = {
  "celular pequeño": { width: 288, height: 405 },
  "celular": { width: 358, height: 500 },
  "celular acostado": { width: 780, height: 300 },
  "plegable abierto": { width: 640, height: 600 },
  "tableta vertical": { width: 736, height: 720 },
  "portátil": { width: 1200, height: 620 },
  "monitor grande": { width: 1360, height: 860 },
}

describe("una o dos páginas", () => {
  it.each(["celular pequeño", "celular"])("%s: una página, para que las fotos no queden diminutas", (name) => {
    expect(showsSpread(SCREENS[name])).toBe(false)
  })

  it.each(["celular acostado", "plegable abierto", "tableta vertical", "portátil", "monitor grande"])(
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
