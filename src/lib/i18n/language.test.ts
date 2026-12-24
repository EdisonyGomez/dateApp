import { describe, expect, it } from "vitest"
import { preferredLanguage, reconcile } from "./language"

describe("preferredLanguage: el primer idioma del teléfono que la app sabe hablar", () => {
  it.each([
    [["es-CO", "en"], "es"],
    [["en-GB"], "en"],
    [["fr-FR", "en-US", "es"], "en"],
    [["ES"], "es"],
    [["fr", "de"], "es"],
    [[], "es"],
  ] as const)("%j → %s", (wanted, language) => expect(preferredLanguage(wanted)).toBe(language))

  it("no confunde otro idioma que empieza igual", () => expect(preferredLanguage(["est", "en"])).toBe("en"))
})

describe("reconcile: el idioma de la cuenta y el del teléfono", () => {
  it("manda el que la persona ya eligió en su cuenta", () => {
    expect(reconcile("en", "es")).toEqual({ use: "en", save: false })
    expect(reconcile("es", "es")).toEqual({ use: "es", save: false })
  })
  it("si la cuenta no tiene ninguno, se queda con el del teléfono", () => {
    expect(reconcile(null, "en")).toEqual({ use: "en", save: true })
    expect(reconcile("klingon", "en")).toEqual({ use: "en", save: true })
  })
  it("si la base todavía no guarda idiomas, no intenta guardarlo", () => {
    expect(reconcile(undefined, "en")).toEqual({ use: "en", save: false })
  })
})
