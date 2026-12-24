import { describe, expect, it } from "vitest"
import { pathTo, viewOf } from "./views"

describe("viewOf", () => {
  it("abre el diario si la dirección no pide nada, o pide algo que no existe", () => {
    expect(viewOf("")).toBe("diary")
    expect(viewOf("?tab=papelera")).toBe("diary")
  })

  it("abre la sección que pide un aviso", () => {
    expect(viewOf("?tab=album")).toBe("album")
    expect(viewOf("?tab=diary")).toBe("diary")
  })

  it("marcar un plan como hecho desde el aviso abre el calendario", () => {
    expect(viewOf("?complete=p1&date=2026-03-02")).toBe("calendar")
  })
})

describe("pathTo", () => {
  it("el diario es la portada y lo demás lleva su nombre", () => {
    expect(pathTo("diary")).toBe("/")
    expect(pathTo("games")).toBe("/?tab=games")
  })

  it("editar una carta dice cuál, y vuelve a leerse igual", () => {
    expect(pathTo("write", "a1")).toBe("/?tab=write&letter=a1")
    expect(viewOf("?tab=write&letter=a1")).toBe("write")
  })
})
