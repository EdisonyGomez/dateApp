import { describe, expect, it, vi } from "vitest"
import { languageOf } from "./language.ts"

/** la base solo como la usa languageOf: profiles → language de una persona */
const base = (answer: { data: unknown; error?: unknown }) =>
  ({ from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => answer }) }) }) }) as unknown as Parameters<
    typeof languageOf
  >[0]

describe("idioma en que se le escribe a cada quien", () => {
  it("es el que eligió en su cuenta", async () => {
    expect(await languageOf(base({ data: { language: "en" } }), "ana")).toBe("en")
    expect(await languageOf(base({ data: { language: "es" } }), "ana")).toBe("es")
  })

  it("si todavía no eligió, español", async () => {
    expect(await languageOf(base({ data: { language: null } }), "ana")).toBe("es")
    expect(await languageOf(base({ data: null }), "ana")).toBe("es")
  })

  it("no saberlo no deja a nadie sin aviso", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined)
    expect(await languageOf(base({ data: null, error: new Error("no existe la columna") }), "ana")).toBe("es")
  })
})
