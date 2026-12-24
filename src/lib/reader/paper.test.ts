import { describe, expect, it } from "vitest"
import { curl, dragReach, edgeOf, facing, glide, liftFor, settleTime, turnsOver } from "./paper"

const STRIPS = 10
const steps = Array.from({ length: 21 }, (_, i) => i / 20)

describe("curl: la hoja en cada momento del giro", () => {
  it("empieza acostada a la derecha y termina acostada a la izquierda", () => {
    for (const { angle, z } of curl(0, STRIPS)) expect([angle, z]).toEqual([0, 0])
    for (const { angle, z } of curl(1, STRIPS)) {
      expect(angle).toBeCloseTo(Math.PI)
      expect(z).toBeCloseTo(0)
    }
  })
  it("a mitad de camino está doblada: el borde va adelante del lomo", () => {
    const strips = curl(0.4, STRIPS)
    expect(strips[STRIPS - 1].angle).toBeGreaterThan(strips[0].angle + 0.5)
  })
  it("nunca atraviesa la página de abajo", () => {
    for (const step of steps) for (const { z } of curl(step, STRIPS)) expect(z).toBeGreaterThanOrEqual(-1e-9)
  })
  it("las tiras quedan unidas: cada una empieza donde acaba la anterior", () => {
    const strips = curl(0.35, STRIPS)
    for (let i = 1; i < STRIPS; i++) {
      expect(strips[i].x).toBeCloseTo(strips[i - 1].x + Math.cos(strips[i - 1].angle) / STRIPS)
      expect(strips[i].z).toBeCloseTo(strips[i - 1].z + Math.sin(strips[i - 1].angle) / STRIPS)
    }
  })
  it("la tapa es dura: gira sin doblarse", () => {
    const [{ angle }, ...rest] = curl(0.4, 4, true)
    for (const strip of rest) expect(strip.angle).toBeCloseTo(angle)
  })
})

describe("facing: qué cara de la tira mira al lector", () => {
  it("acostada solo muestra una", () => {
    expect(facing(0)).toBe("front")
    expect(facing(1)).toBe("front")
    expect(facing(Math.PI)).toBe("back")
    expect(facing(2.2)).toBe("back")
  })
  it("casi de canto puede ser cualquiera: depende de desde dónde se mira", () => {
    expect(facing(Math.PI / 2)).toBe("either")
    expect(facing(Math.PI / 2 - 0.25)).toBe("either")
    expect(facing(Math.PI / 2 + 0.25)).toBe("either")
  })
})

describe("el borde sigue al dedo", () => {
  it("va de un lado al otro sin retroceder", () => {
    const edges = steps.map((step) => edgeOf(step))
    expect(edges[0]).toBeCloseTo(1)
    expect(edges[20]).toBeCloseTo(-1)
    for (let i = 1; i < edges.length; i++) expect(edges[i]).toBeLessThan(edges[i - 1])
  })
  it("liftFor encuentra el momento en que el borde está donde el dedo", () => {
    for (const edge of [0.95, 0.4, 0, -0.6]) expect(edgeOf(liftFor(edge))).toBeCloseTo(edge, 2)
  })
  it("fuera del libro se queda en los extremos", () => {
    expect(liftFor(3)).toBe(0)
    expect(liftFor(-3)).toBe(1)
  })
  it("tomada del borde lo sigue exacto; tomada más adentro, alcanza a darse la vuelta", () => {
    expect(dragReach("next", 1, 2)).toBeCloseTo(1)
    expect(dragReach("next", 0.5, 2) * 1.5).toBeCloseTo(2)
    expect(dragReach("prev", -1, 2)).toBeCloseTo(1)
  })
  it("con una sola página, un gesto de menos de una página basta", () => {
    expect(dragReach("next", 0.9, 1) * 0.9).toBeGreaterThanOrEqual(2)
    expect(dragReach("prev", 0.1, 1) * 0.9).toBeGreaterThanOrEqual(2)
  })
})

describe("al soltarla", () => {
  it("cae del lado en que quedó", () => {
    expect(turnsOver(0.6, 0)).toBe(true)
    expect(turnsOver(0.3, 0)).toBe(false)
  })
  it("un gesto rápido manda sobre la posición", () => {
    expect(turnsOver(0.15, 1.2)).toBe(true)
    expect(turnsOver(0.8, -1.2)).toBe(false)
  })
  it("sigue con la velocidad que traía, llega justo y no se pasa", () => {
    for (const velocity of [0, 0.8, 6]) {
      const path = steps.map((step) => glide(0.3, 1, velocity, 0.5, step))
      expect(path[0]).toBeCloseTo(0.3)
      expect(path[20]).toBeCloseTo(1)
      for (let i = 1; i < path.length; i++) expect(path[i]).toBeGreaterThanOrEqual(path[i - 1] - 1e-9)
      expect(Math.max(...path)).toBeLessThanOrEqual(1 + 1e-9)
    }
    expect(glide(0.3, 1, 0.8, 0.5, 0.05)).toBeGreaterThan(glide(0.3, 1, 0, 0.5, 0.05))
  })
  it("cuanto menos le falta, menos tarda", () => {
    expect(settleTime(0.9, 1)).toBeLessThan(settleTime(0, 1))
    expect(settleTime(1, 1)).toBeGreaterThan(0)
  })
})
