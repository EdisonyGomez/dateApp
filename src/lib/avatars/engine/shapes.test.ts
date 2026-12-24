import { describe, expect, it } from "vitest"
import { heightOf, OPTIONS, STARTER_LOOKS, type Look } from "../look"
import { FIGURES, type FigureName } from "./figures"
import { MOVES } from "./moves"
import { sculpt } from "./sdf"
import { partKey, recipeOf, type Part } from "./shapes"
import { ALWAYS_NEEDED, BONES, headPieces, partsFor } from "./wardrobe"

/** un avatar por cada opción del catálogo */
const everyLook = Object.entries(OPTIONS).flatMap(([field, options]) =>
  options.flatMap((id) => STARTER_LOOKS.map((look) => ({ ...look, hat: "nada", [field]: id }) as Look)),
)
const figures = Object.entries(FIGURES).flatMap(([name, pieces]) =>
  pieces.map((_, i): Part => ["figure", name as FigureName, i]),
)
const parts = new Map<string, Part>()
for (const part of [...ALWAYS_NEEDED, ...figures, ...everyLook.flatMap(partsFor)]) parts.set(partKey(part), part)

describe("piezas del avatar", () => {
  it("cubren todo el catálogo", () => {
    expect(parts.size).toBeGreaterThan(80)
    expect(Object.values(MOVES).filter(({ prop }) => prop).length).toBeGreaterThan(3)
  })

  it.each([...parts])("%s se puede esculpir y no sale cortada", (_key, part) => {
    const { solid, min, max, cell } = recipeOf(part)
    const mesh = sculpt(solid, min, max, cell)
    expect(mesh.index.length).toBeGreaterThan(60)
    expect(mesh.position.every(Number.isFinite)).toBe(true)

    const edges = new Map<number, number>()
    for (let i = 0; i < mesh.index.length; i += 3)
      for (const [a, b] of [
        [0, 1],
        [1, 2],
        [2, 0],
      ]) {
        const [p, q] = [mesh.index[i + a], mesh.index[i + b]]
        const key = Math.min(p, q) * 1e6 + Math.max(p, q)
        edges.set(key, (edges.get(key) ?? 0) + 1)
      }
    // una pieza cortada por su caja deja aristas de un solo triángulo
    const open = [...edges.values()].filter((sides) => sides === 1).length
    expect(open).toBe(0)
  })
})

describe("altura del avatar", () => {
  const tops = new Map<string, number>()
  const topOf = (part: Part) => {
    const key = partKey(part)
    if (!tops.has(key)) {
      const { solid, min, max, cell } = recipeOf(part)
      tops.set(
        key,
        sculpt(solid, min, max, cell).position.reduce((top, value, i) => (i % 3 === 1 ? Math.max(top, value) : top), -9),
      )
    }
    return tops.get(key)!
  }

  it("alcanza para lo que lleve en la cabeza, orejas largas incluidas", () => {
    for (const look of everyLook) {
      const top = Math.max(...headPieces(look).map(({ part, position, scale = 1 }) => (position?.[1] ?? 0) + topOf(part) * scale))
      expect(BONES.head + top, JSON.stringify(look)).toBeLessThanOrEqual(heightOf(look))
    }
  })

  it("solo cambia con las orejas largas", () => {
    const heights = new Set(everyLook.filter(({ outfit }) => outfit !== "conejo").map(heightOf))
    expect(heights.size).toBe(1)
    expect([...heights][0]).toBeLessThan(heightOf({ ...STARTER_LOOKS[0], outfit: "conejo" }))
  })
})
