import { describe, expect, it } from "vitest"
import { OPTIONS, PALETTES, STARTER_LOOKS, colorLabel, hiddenFields, parseLook, starterLook, surpriseLook } from "./look"

const [first, second] = STARTER_LOOKS

describe("parseLook: lo guardado puede venir incompleto o dañado", () => {
  it("conserva lo que existe en el catálogo", () => {
    expect(parseLook({ ...second, hair: "afro", skin: "ebano" }, first)).toEqual({ ...second, hair: "afro", skin: "ebano" })
  })

  it("cambia cada valor desconocido por el de base, sin perder el resto", () => {
    const look = parseLook({ hair: "cresta-de-2030", top: "cielo", hat: 7 }, first)
    expect(look).toEqual({ ...first, top: "cielo" })
  })

  it.each([null, undefined, "texto", 3, []])("aguanta %j", (junk) => {
    expect(parseLook(junk, first)).toEqual(first)
  })

  it("no se deja engañar por nombres que todo objeto trae", () => {
    expect(parseLook({ hair: "constructor", top: "toString" }, first)).toEqual(first)
  })
})

describe("starterLook: cómo se ve quien todavía no crea su avatar", () => {
  it("los dos ven lo mismo y no salen repetidos", () => {
    const ana = starterLook("a1", "b2")
    const beto = starterLook("b2", "a1")
    expect(ana).not.toEqual(beto)
    // desde el teléfono de Beto, Ana se calcula igual
    expect(starterLook("a1", "b2")).toEqual(ana)
  })

  it("funciona sin pareja", () => {
    expect(STARTER_LOOKS).toContainEqual(starterLook("a1", null))
  })
})

describe("surpriseLook", () => {
  it("siempre arma un avatar válido", () => {
    for (let seed = 0; seed < 60; seed++) {
      const rand = sequence(seed)
      const look = surpriseLook(rand)
      expect(parseLook(look, first)).toEqual(look)
    }
  })
})

describe("hiddenFields: no se ofrece lo que no se vería", () => {
  it("la pijama tapa pantalón, zapatos, estampado y gorro", () => {
    expect(hiddenFields({ ...first, outfit: "oso" })).toEqual(new Set(["print", "bottom", "shoes", "hat"]))
  })
  it("un vestido no lleva pantalón", () => {
    expect(hiddenFields({ ...first, outfit: "vestido" })).toEqual(new Set(["bottom"]))
  })
  it("un buzo deja elegir todo", () => {
    expect(hiddenFields({ ...first, outfit: "buzo" }).size).toBe(0)
  })
})

it("todos los colores tienen un nombre que se puede leer en voz alta", () => {
  expect(colorLabel("cafe")).toBe("café")
  expect(colorLabel("lavanda")).toBe("lavanda")
  expect(Object.values(PALETTES).every((palette) => Object.keys(palette).length > 4)).toBe(true)
  expect(Object.values(OPTIONS).every((options) => Object.values(options).every((label) => /^\p{Lu}/u.test(label)))).toBe(true)
})

/** números entre 0 y 1 repetibles */
function sequence(seed: number) {
  let state = seed + 1
  return () => (state = (state * 16807) % 2147483647) / 2147483647
}
