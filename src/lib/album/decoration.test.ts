import { describe, expect, it } from "vitest"
import { decorationFor } from "./decoration"

const firstTwenty = Array.from({ length: 20 }, (_, i) => decorationFor(i, { width: 4, height: 3 }))

describe("decorar solo al pegar", () => {
  it("el álbum se ve variado: aparecen los cuatro marcos", () => {
    expect(new Set(firstTwenty.map((d) => d.frame)).size).toBe(4)
  })

  it("dos fotos seguidas nunca llevan el mismo marco", () => {
    for (let i = 1; i < firstTwenty.length; i++) expect(firstTwenty[i].frame).not.toBe(firstTwenty[i - 1].frame)
  })

  it("los stickers acompañan sin saturar: entre un tercio y dos tercios de las fotos", () => {
    const withSticker = firstTwenty.filter((d) => d.sticker !== null).length
    expect(withSticker).toBeGreaterThanOrEqual(7)
    expect(withSticker).toBeLessThanOrEqual(14)
  })

  it("una foto muy alargada no va en corazón, que recortaría a alguien", () => {
    const wide = Array.from({ length: 20 }, (_, i) => decorationFor(i, { width: 16, height: 9 }))
    const tall = Array.from({ length: 20 }, (_, i) => decorationFor(i, { width: 9, height: 16 }))
    expect([...wide, ...tall].map((d) => d.frame)).not.toContain("corazon")
  })
})
