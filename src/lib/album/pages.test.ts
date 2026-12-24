import { describe, expect, it } from "vitest"
import { buildPages, photoAt, placeOf, planPasting, slotsFor } from "./pages"
import { photo, photos } from "./testPhotos"

const idsByPage = (pages: ReturnType<typeof buildPages>) =>
  pages.flatMap((page) => (page.kind === "photos" ? [page.photos.map((p) => p.id)] : []))

describe("repartir las fotos en páginas", () => {
  it("un álbum vacío tiene título y un hueco para la primera foto", () => {
    expect(buildPages([]).map((page) => page.kind)).toEqual(["title", "next"])
  })

  it("alterna páginas de una, dos y tres fotos sin perder ni repetir ninguna", () => {
    expect(idsByPage(buildPages(photos(8)))).toEqual([["f1"], ["f2", "f3"], ["f4"], ["f5", "f6", "f7"], ["f8"]])
  })

  it("va de la foto más antigua a la más nueva, sin importar cuándo se pegó", () => {
    const pages = buildPages([
      photo({ id: "nieve", takenOn: "2026-12-05", createdAt: "2026-12-06T10:00:00Z" }),
      photo({ id: "playa", takenOn: "2026-07-18", createdAt: "2026-12-20T10:00:00Z" }),
    ])
    expect(idsByPage(pages)).toEqual([["playa"], ["nieve"]])
  })

  it("el mismo día se respeta el orden en que se pegaron", () => {
    const pages = buildPages([
      photo({ id: "postre", createdAt: "2026-05-01T21:00:00Z" }),
      photo({ id: "cena", createdAt: "2026-05-01T20:00:00Z" }),
    ])
    expect(idsByPage(pages)).toEqual([["cena"], ["postre"]])
  })

  it.each([0, 1, 2, 3, 4, 5, 9, 40])("con %i fotos el total de páginas es par: cada hoja tiene dos caras", (count) => {
    expect(buildPages(photos(count)).length % 2).toBe(0)
  })
})

describe("tocar la página", () => {
  const [, single, pair] = buildPages(photos(3))

  it("tocar el centro de una página de una sola foto la abre", () => {
    expect(photoAt(single, 0.5, 0.5)?.id).toBe("f1")
  })

  it("en una página de dos, arriba está la primera y abajo la segunda", () => {
    expect(photoAt(pair, 0.4, 0.25)?.id).toBe("f2")
    expect(photoAt(pair, 0.6, 0.75)?.id).toBe("f3")
  })

  it("el margen del papel no abre ninguna foto", () => {
    expect(photoAt(single, 0.02, 0.02)).toBeNull()
  })

  it("una página sin fotos no abre nada", () => {
    expect(photoAt({ kind: "title" }, 0.5, 0.5)).toBeNull()
  })
})

describe("dónde quedan las fotos recién pegadas", () => {
  const pages = buildPages(photos(8))

  it("agrupa por página, en el orden del álbum", () => {
    expect(planPasting(pages, ["f6", "f1", "f5"])).toEqual([
      { page: 1, photoIds: ["f1"] },
      { page: 4, photoIds: ["f5", "f6"] },
    ])
  })

  it("ignora fotos que ya no están", () => {
    expect(planPasting(pages, ["borrada"])).toEqual([])
  })
})

describe("el hueco para seguir pegando", () => {
  const gap = (count: number) => buildPages(photos(count)).find((page) => page.kind === "next")
  it("en un álbum vacío invita a pegar la primera", () => {
    expect(gap(0)).toMatchObject({ first: true })
    expect(gap(4)).toMatchObject({ first: false })
  })
})

describe("encontrar una foto", () => {
  const pages = buildPages(photos(3))

  it("dice qué lugar ocupa en su página", () => {
    expect(placeOf(pages[2], "f3")).toEqual({ photo: expect.objectContaining({ id: "f3" }), slot: slotsFor(2)[1] })
  })

  it("no la encuentra en otra página", () => {
    expect(placeOf(pages[1], "f3")).toBeNull()
    expect(placeOf(pages[0], "f3")).toBeNull()
  })
})
