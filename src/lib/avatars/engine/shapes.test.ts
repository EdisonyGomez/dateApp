import { describe, expect, it } from "vitest"
import { OPTIONS, STARTER_LOOKS, type Look } from "../look"
import { MOVES } from "./moves"
import { sculpt } from "./sdf"
import { partKey, recipeOf, type Part } from "./shapes"
import { ALWAYS_NEEDED, partsFor } from "./wardrobe"

/** un avatar por cada opción del catálogo */
const everyLook = Object.entries(OPTIONS).flatMap(([field, options]) =>
  Object.keys(options).flatMap((id) => STARTER_LOOKS.map((look) => ({ ...look, hat: "nada", [field]: id }) as Look)),
)
const parts = new Map<string, Part>()
for (const part of [...ALWAYS_NEEDED, ...everyLook.flatMap(partsFor)]) parts.set(partKey(part), part)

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
