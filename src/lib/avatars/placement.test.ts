import { describe, expect, it } from "vitest"
import { deskPlacement, homePlacement, letterPlacement, panelPlacement, studioPlacement, type Box, type View } from "./placement"

const phone: View = { width: 390, height: 844, scrollY: 0 }
const desktop: View = { width: 1440, height: 900, scrollY: 0 }
const box = (left: number, top: number, width: number, height: number): Box => ({ left, top, width, height })

describe("en casa", () => {
  const scene = box(0, 62, 390, 480)
  const props = { scene, bench: box(120, 430, 150, 66), mailbox: box(330, 400, 50, 100), night: false }

  it("los para a los dos en el piso, uno a cada lado del centro", () => {
    const { spots } = homePlacement(props, phone)
    expect(spots.me!.x).toBeLessThan(195)
    expect(spots.partner!.x).toBeGreaterThan(195)
    expect(spots.me!.y).toBe(spots.partner!.y)
    expect(spots.me!.y).toBeLessThan(scene.top + scene.height)
  })

  it("caben enteros a lo ancho de un teléfono pequeño", () => {
    const small: View = { width: 320, height: 568, scrollY: 0 }
    const { spots, scale } = homePlacement({ ...props, scene: box(0, 62, 320, 400) }, small)
    expect(spots.me!.x - scale * 0.6).toBeGreaterThan(0)
    expect(spots.partner!.x + scale * 0.6).toBeLessThan(320)
  })

  it("en pantallas grandes no se agrandan sin límite ni pasean hasta los bordes", () => {
    const wide = homePlacement({ ...props, scene: box(0, 72, 2560, 520) }, { width: 2560, height: 1300, scrollY: 0 })
    expect(wide.scale).toBeLessThanOrEqual(116)
    expect(wide.range[1] - wide.range[0]).toBeLessThan(800)
  })

  it("sin pareja vinculada queda uno solo, en el centro", () => {
    const { spots } = homePlacement({ ...props, alone: true }, phone)
    expect(spots.partner).toBeNull()
    expect(spots.me!.x).toBe(195)
  })
})

describe("sobre las cartas", () => {
  const letters = [
    { id: "a", by: "me" as const, box: box(40, 200, 330, 180) },
    { id: "b", by: "partner" as const, box: box(20, 470, 330, 180) },
    { id: "c", by: "me" as const, box: box(40, 740, 330, 180) },
  ]

  it("cada quien se sienta en su carta más cercana al centro de la vista", () => {
    const { spots } = letterPlacement(letters, 62, phone)
    expect(spots.me).toMatchObject({ key: "a", seated: true })
    expect(spots.partner).toMatchObject({ key: "b", seated: true })
    expect(spots.me!.x).toBeGreaterThan(40)
    expect(spots.me!.x).toBeLessThan(370)
  })

  it("las alturas son de la página, no de la ventana", () => {
    const { spots } = letterPlacement(letters, 62, { ...phone, scrollY: 1000 })
    expect(spots.me!.y).toBeGreaterThan(1190)
  })

  it("si no hay carta suya a la vista, no aparece", () => {
    const { spots } = letterPlacement(letters.slice(0, 1), 62, phone)
    expect(spots.partner).toBeNull()
  })

  it("no se sientan donde la barra los taparía", () => {
    const { spots } = letterPlacement([{ id: "x", by: "me", box: box(40, 70, 330, 180) }], 62, phone)
    expect(spots.me).toBeNull()
  })
})

describe("en el buscador", () => {
  it("se sientan en el borde del panel, fijos en la pantalla", () => {
    const placement = panelPlacement(box(0, 420, 390, 424), phone)
    expect(placement.space).toBe("screen")
    expect(placement.spots.me!.y).toBeCloseTo(426)
    expect(placement.spots.partner!.x).toBeGreaterThan(placement.spots.me!.x)
  })

  it("si el teclado deja el panel muy arriba, se van", () => {
    expect(panelPlacement(box(0, 90, 390, 300), phone).spots).toEqual({ me: null, partner: null })
  })
})

describe("en el escritorio y el taller", () => {
  it("al escribir se sientan sobre la hoja", () => {
    const { spots } = deskPlacement(box(14, 250, 362, 900), { ...phone, scrollY: 40 })
    expect(spots.me!.y).toBeCloseTo(296)
    expect(spots.me!.seated && spots.partner!.seated).toBe(true)
  })

  it("en el teléfono el taller muestra solo el avatar propio, fijo con su tarima", () => {
    const { spots, space } = studioPlacement(box(0, 62, 390, 290), phone)
    expect(spots.partner).toBeNull()
    expect(space).toBe("screen")
  })

  it("con espacio, la pareja mira desde atrás y no se sale de la pantalla", () => {
    const { spots, scale } = studioPlacement(box(120, 92, 600, 680), desktop)
    expect(spots.partner!.depth).toBeLessThan(0)
    expect(spots.partner!.size).toBeLessThan(1)
    expect(spots.partner!.x - scale * spots.partner!.size! * 0.4).toBeGreaterThan(0)
  })
})
