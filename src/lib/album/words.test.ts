import { describe, expect, it } from "vitest"
import { photo } from "./testPhotos"
import { albumSubtitle, describePhoto, partnerPasted, pasteLabel, unpastedNotice, unreadableNotice } from "./words"

describe("textos del álbum", () => {
  it("la primera página cuenta las fotos y desde cuándo", () => {
    expect(albumSubtitle([])).toBe("Listo para la primera foto")
    expect(albumSubtitle([photo({ id: "a", takenOn: "2026-07-18" })])).toBe("1 foto, desde julio de 2026")
    expect(albumSubtitle([photo({ id: "a", takenOn: "2026-07-18" }), photo({ id: "b", takenOn: "2026-02-01" })])).toBe("2 fotos, desde febrero de 2026")
  })

  it("una foto se describe con su texto, o con su fecha si no tiene", () => {
    expect(describePhoto(photo({ id: "a", caption: "La playa" }))).toBe("La playa")
    expect(describePhoto(photo({ id: "a", caption: "", takenOn: "2026-01-01" }))).toBe("Foto del 1 de enero de 2026")
  })

  it("concuerda en singular y plural", () => {
    expect(pasteLabel(1)).toBe("Pegar 1 foto")
    expect(pasteLabel(4)).toBe("Pegar 4 fotos")
    expect(partnerPasted("Ana", 1)).toBe("Ana pegó una foto")
    expect(partnerPasted("Ana", 3)).toBe("Ana pegó 3 fotos")
    expect(partnerPasted(undefined, 3)).toBe("Tu pareja pegó 3 fotos")
  })

  it("dice qué fotos no se pudieron abrir", () => {
    expect(unreadableNotice(["IMG_1.heic"])).toBe("“IMG_1.heic” no se pudo abrir. Guárdala como JPG y prueba de nuevo.")
    expect(unreadableNotice(["a.heic", "b.heic"])).toBe("2 fotos no se pudieron abrir. Guárdalas como JPG y prueba de nuevo.")
  })

  it("si algo falló al subir, solo dice que hay otras pegadas cuando las hay", () => {
    expect(unpastedNotice(1, 2)).toBe("Una foto no se pudo subir. Las demás ya están en el álbum.")
    expect(unpastedNotice(3, 1)).toBe("3 fotos no se pudieron subir. Las demás ya están en el álbum.")
    expect(unpastedNotice(1, 0)).toBe("La foto no se pudo subir. Revisa tu conexión e inténtalo de nuevo.")
    expect(unpastedNotice(3, 0)).toBe("Las fotos no se pudieron subir. Revisa tu conexión e inténtalo de nuevo.")
  })
})
