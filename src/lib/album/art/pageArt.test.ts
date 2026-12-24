import { describe, expect, it } from "vitest"
import { buildPages } from "../pages"
import { photo } from "../testPhotos"
import { fingerprint, type PageContext } from "./pageArt"

const image = {} as HTMLImageElement
const context = (change: Partial<PageContext> = {}): PageContext => ({
  title: "Juntitos",
  subtitle: "1 foto, desde julio de 2026",
  invite: () => "Aquí va la próxima",
  imageOf: () => image,
  ...change,
})
const pageWith = (change = {}) => buildPages([photo({ id: "a", ...change })])[1]
const titlePage = buildPages([])[0]

/** Volver a pintar una página cuesta; solo vale la pena si se vería distinta. */
describe("cuándo hay que volver a pintar una página", () => {
  const before = fingerprint(pageWith(), context())

  it("cuando cambia algo que se ve en ella", () => {
    expect(fingerprint(pageWith({ caption: "Hola" }), context())).not.toBe(before)
    expect(fingerprint(pageWith({ frame: "ondas" }), context())).not.toBe(before)
    expect(fingerprint(pageWith({ sticker: "nube" }), context())).not.toBe(before)
    expect(fingerprint(pageWith(), context({ imageOf: () => undefined }))).not.toBe(before)
    expect(fingerprint(pageWith(), context({ hidden: new Set(["a"]) }))).not.toBe(before)
    expect(fingerprint(titlePage, context({ title: "Tú y yo" }))).not.toBe(fingerprint(titlePage, context()))
  })

  it("no cuando el cambio es de otra página", () => {
    expect(fingerprint(pageWith(), context({ title: "Tú y yo", hidden: new Set(["b"]) }))).toBe(before)
  })
})
