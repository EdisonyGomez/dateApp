import { describe, expect, it } from "vitest"
import { photo } from "../testPhotos"
import { FRAMES } from "../types"
import { frameLayout } from "./frameLayout"

const BOX = { w: 620, h: 575 }
const SHAPES = { apaisada: [1600, 900], cuadrada: [1000, 1000], vertical: [900, 1600], panorámica: [4000, 1000] }

const cases = FRAMES.flatMap((frame) =>
  Object.entries(SHAPES).flatMap(([shape, [width, height]]) =>
    ["", "Un texto"].map((caption) => ({ frame, shape, caption, subject: photo({ id: "f1", frame, width, height, caption, sticker: "flor" }) })),
  ),
)

describe.each(cases)("$frame con foto $shape y texto “$caption”", ({ subject }) => {
  const layout = frameLayout(subject, BOX)

  it("ocupa bien su lugar sin salirse", () => {
    expect(layout.width).toBeLessThanOrEqual(BOX.w + 0.01)
    expect(layout.height).toBeLessThanOrEqual(BOX.h + 0.01)
    // toca al menos uno de los dos límites: no queda una foto chiquita
    expect(Math.max(layout.width / BOX.w, layout.height / BOX.h)).toBeCloseTo(1, 2)
  })

  it("la imagen y el texto quedan dentro del marco", () => {
    const { picture, caption } = layout
    expect(picture.x).toBeGreaterThanOrEqual(-layout.width / 2)
    expect(picture.x + picture.w).toBeLessThanOrEqual(layout.width / 2 + 0.01)
    expect(picture.y + picture.h).toBeLessThanOrEqual(layout.height / 2 + 0.01)
    expect(caption === null).toBe(subject.caption === "")
    if (caption) expect(Math.abs(caption.y)).toBeLessThan(layout.height / 2)
  })
})

it("solo la polaroid se pega con cinta", () => {
  const withTape = FRAMES.filter((frame) => frameLayout(photo({ id: "a", frame }), BOX).tape !== null)
  expect(withTape).toEqual(["polaroid"])
})

it("sin sticker elegido no hay lugar para sticker", () => {
  expect(frameLayout(photo({ id: "a", sticker: null }), BOX).sticker).toBeNull()
})

it("cambiar el texto o el marco no cambia los colores de la foto", () => {
  const before = frameLayout(photo({ id: "abc" }), BOX)
  const after = frameLayout(photo({ id: "abc", caption: "Hola", frame: "ondas" }), BOX)
  expect(after.color).toBe(before.color)
})
