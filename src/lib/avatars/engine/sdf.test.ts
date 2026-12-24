import { describe, expect, it } from "vitest"
import { ball, box, onFront, sculpt, smin, type Solid } from "./sdf"

const sphere: Solid = (x, y, z) => ball(x, y, z, 0.5)
const mesh = sculpt(sphere, [-0.7, -0.7, -0.7], [0.7, 0.7, 0.7], 0.08)

describe("sculpt", () => {
  it("la malla de una bola queda sobre la bola, con normales hacia afuera", () => {
    for (let i = 0; i < mesh.position.length; i += 3) {
      const [x, y, z] = mesh.position.subarray(i, i + 3)
      const [a, b, c] = mesh.normal.subarray(i, i + 3)
      expect(Math.hypot(x, y, z)).toBeCloseTo(0.5, 3)
      expect((x * a + y * b + z * c) / 0.5).toBeCloseTo(1, 2)
    }
  })

  it("queda cerrada: cada arista la comparten dos triángulos", () => {
    const edges = new Map<string, number>()
    for (let i = 0; i < mesh.index.length; i += 3)
      for (const [a, b] of [
        [0, 1],
        [1, 2],
        [2, 0],
      ]) {
        const key = [mesh.index[i + a], mesh.index[i + b]].sort((p, q) => p - q).join()
        edges.set(key, (edges.get(key) ?? 0) + 1)
      }
    expect(new Set(edges.values())).toEqual(new Set([2]))
  })

  it("en un borde fino ningún triángulo queda al revés", () => {
    const visor: Solid = (x, y, z) => Math.max(Math.hypot(x, z) - 0.3, Math.abs(y - 0.4 * x * x) - 0.012) - 0.01
    const { index } = sculpt(visor, [-0.4, -0.1, -0.4], [0.4, 0.2, 0.4], 0.03)
    // recorridos en el mismo sentido, dos vecinos cruzan su arista en direcciones opuestas
    const directed = new Set<string>()
    for (let i = 0; i < index.length; i += 3)
      for (const [a, b] of [
        [0, 1],
        [1, 2],
        [2, 0],
      ])
        directed.add(`${index[i + a]}>${index[i + b]}`)
    expect(directed.size).toBe(index.length)
  })

  it("dos piezas que se tocan se funden en una sin costura", () => {
    const joined: Solid = (x, y, z) => smin(ball(x - 0.3, y, z, 0.35), ball(x + 0.3, y, z, 0.35), 0.15)
    // en la cintura hay más material que con una unión simple
    expect(joined(0, 0.2, 0)).toBeLessThan(ball(0.3, 0.2, 0, 0.35))
  })
})

it("onFront encuentra dónde se apoya un rasgo visto de frente", () => {
  const flat: Solid = (x, y, z) => box(x, y, z, 0.6, 0.5, 0.4, 0.05)
  const { point, normal } = onFront(flat, 0.1, -0.1)
  expect(point[2]).toBeCloseTo(0.4, 4)
  expect(normal[2]).toBeCloseTo(1, 4)
})
