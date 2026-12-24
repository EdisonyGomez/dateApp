import { describe, expect, it } from "vitest"
import { photo } from "./testPhotos"
import { latestFromPartner, unseenPhotos } from "./unseen"

const ME = "yo"
const at = (id: string, createdBy: string, createdAt: string) => photo({ id, createdBy, createdAt })
const album = [
  at("vieja", "ella", "2026-12-01T10:00:00Z"),
  at("mia", ME, "2026-12-03T10:00:00Z"),
  at("nueva", "ella", "2026-12-03T11:00:00Z"),
]

describe("fotos que pegó mi pareja y todavía no vi", () => {
  it("son las de después de mi última visita, sin contar las mías", () => {
    expect(unseenPhotos(album, ME, "2026-12-02T00:00:00Z").map((p) => p.id)).toEqual(["nueva"])
  })

  it("la primera vez que abro el álbum, todas las suyas son nuevas", () => {
    expect(unseenPhotos(album, ME, null).map((p) => p.id)).toEqual(["vieja", "nueva"])
  })

  it("después de verlas no vuelven a contar", () => {
    expect(unseenPhotos(album, ME, latestFromPartner(album, ME))).toEqual([])
  })

  it("compara instantes y no textos: Supabase y el navegador los escriben distinto", () => {
    expect(unseenPhotos(album, ME, "2026-12-03T11:00:00.000+00:00")).toEqual([])
  })

  it("pegar una mía no da por vista una suya que llega un poco después", () => {
    const mineLast = [album[0], at("mia", ME, "2026-12-05T10:00:00Z")]
    const seen = latestFromPartner(mineLast, ME)
    expect(unseenPhotos([...mineLast, album[2]], ME, seen).map((p) => p.id)).toEqual(["nueva"])
  })

  it("si mi pareja no pegó ninguna, no hay nada visto", () => {
    expect(latestFromPartner([album[1]], ME)).toBeNull()
  })
})
