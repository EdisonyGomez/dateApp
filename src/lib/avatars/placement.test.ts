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

  it("con el teléfono acostado caben enteros bajo el saludo", () => {
    const low = box(0, 72, 844, 280)
    const { scale } = homePlacement({ ...props, scene: low }, { width: 844, height: 390, scrollY: 0 })
    expect(scale * 2.05 + 26).toBeLessThan(low.height - 50)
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

  it("si la hoja se desplazó y hay sitio a los lados, siguen a la vista junto a ella", () => {
    const { spots, space, scale } = deskPlacement(box(360, -300, 720, 1100), desktop)
    expect(space).toBe("screen")
    expect(spots.me!.x + scale * 0.6).toBeLessThan(360)
    expect(spots.partner!.x - scale * 0.6).toBeGreaterThan(1080)
    expect(spots.me!.x - scale * 0.6).toBeGreaterThan(0)
    expect(spots.me!.y).toBeLessThan(desktop.height)
    // cada quien mira hacia la hoja
    expect(spots.me!.facing).toBeGreaterThan(0)
    expect(spots.partner!.facing).toBeLessThan(0)
  })

  it("sin sitio a los lados se quedan en el borde de la hoja, aunque no se vea", () => {
    const { spots, space } = deskPlacement(box(14, -300, 362, 1100), { ...phone, scrollY: 550 })
    expect(space).not.toBe("screen")
    expect(spots.me!.y).toBeCloseTo(256)
  })

  it("en el teléfono el taller muestra solo el avatar propio, fijo con su tarima", () => {
    const { spots, space } = studioPlacement(box(0, 62, 390, 290), 2.1, phone)
    expect(spots.partner).toBeNull()
    expect(space).toBe("screen")
  })

  it("con espacio, la pareja mira desde atrás y no se sale de la pantalla", () => {
    const { spots, scale } = studioPlacement(box(120, 92, 600, 680), 2.1, desktop)
    expect(spots.partner!.depth).toBeLessThan(0)
    expect(spots.partner!.size).toBeLessThan(1)
    expect(spots.partner!.x - scale * spots.partner!.size! * 0.4).toBeGreaterThan(0)
  })

  it.each([
    ["teléfono", box(0, 62, 390, 290), phone],
    ["teléfono acostado", box(32, 92, 400, 278), { width: 844, height: 390, scrollY: 0 }],
    ["escritorio", box(120, 92, 600, 680), desktop],
  ])("quien lleva orejas largas cabe entero en la tarima: %s", (_name, platform, view) => {
    const { spots, scale } = studioPlacement(platform, 2.6, view)
    expect(spots.me!.y - scale * 2.6).toBeGreaterThanOrEqual(platform.top)
  })
})
