import { describe, expect, it, vi } from "vitest"
import { sculpt } from "./sdf"
import { Sculptor } from "./sculptor"
import { recipeOf, type Part } from "./shapes"

const carve = async (part: Part) => {
  const { solid, min, max, cell } = recipeOf(part)
  return sculpt(solid, min, max, cell * 2)
}
const dot: Part = ["dot"]
const hand: Part = ["hand"]

describe("Sculptor", () => {
  it("entrega la malla cuando ya está lista, con normales", async () => {
    const sculptor = new Sculptor(carve)
    await sculptor.load([hand])
    const geometry = sculptor.mold(hand)
    expect(geometry.getAttribute("position").count).toBeGreaterThan(50)
    expect(geometry.getAttribute("normal").count).toBe(geometry.getAttribute("position").count)
  })

  it("esculpe cada pieza una sola vez, aunque la pidan varios a la vez", async () => {
    const spy = vi.fn(carve)
    const sculptor = new Sculptor(spy)
    await Promise.all([sculptor.load([hand, dot]), sculptor.load([hand])])
    await sculptor.load([hand])
    expect(spy).toHaveBeenCalledTimes(2)
    expect(sculptor.mold(hand)).toBe(sculptor.mold(hand))
  })

  it("dice si ya tiene todo, para no quitarle la ropa a nadie mientras tanto", async () => {
    const sculptor = new Sculptor(carve)
    expect(sculptor.has([hand, dot])).toBe(false)
    await sculptor.load([hand, dot])
    expect(sculptor.has([hand, dot])).toBe(true)
  })

  it("si una pieza falla, se puede volver a pedir", async () => {
    const flaky = vi.fn(carve).mockRejectedValueOnce(new Error("se cayó el worker"))
    const sculptor = new Sculptor(flaky)
    await expect(sculptor.load([dot])).rejects.toThrow("se cayó el worker")
    await sculptor.load([dot])
    expect(sculptor.has([dot])).toBe(true)
  })
})
