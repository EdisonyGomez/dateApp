import { describe, expect, it } from "vitest"
import { photo } from "./testPhotos"
import { albumWords } from "./texts"
import { albumSubtitle, describePhoto, unpastedNotice } from "./words"

const { es, en } = albumWords

describe("textos del álbum", () => {
  it("la primera página cuenta las fotos y desde cuándo", () => {
    expect(albumSubtitle([], "es")).toBe("Listo para la primera foto")
    expect(albumSubtitle([photo({ id: "a", takenOn: "2026-07-18" })], "es")).toBe("1 foto, desde julio de 2026")
    expect(albumSubtitle([photo({ id: "a", takenOn: "2026-07-18" }), photo({ id: "b", takenOn: "2026-02-01" })], "es")).toBe("2 fotos, desde febrero de 2026")
  })

  it("una foto se describe con su texto, o con su fecha si no tiene", () => {
    expect(describePhoto(photo({ id: "a", caption: "La playa" }), "es")).toBe("La playa")
    expect(describePhoto(photo({ id: "a", caption: "", takenOn: "2026-01-01" }), "es")).toBe("Foto del 1 de enero de 2026")
  })

  it("concuerda en singular y plural", () => {
    expect(es.paste(1)).toBe("Pegar 1 foto")
    expect(es.paste(4)).toBe("Pegar 4 fotos")
    expect(es.partnerPasted("Ana", 1)).toBe("Ana pegó una foto")
    expect(es.partnerPasted("Ana", 3)).toBe("Ana pegó 3 fotos")
    expect(es.partnerPasted(undefined, 3)).toBe("Tu pareja pegó 3 fotos")
  })

  it("dice qué fotos no se pudieron abrir", () => {
    expect(es.unreadable(["IMG_1.heic"])).toBe("“IMG_1.heic” no se pudo abrir. Guárdala como JPG y prueba de nuevo.")
    expect(es.unreadable(["a.heic", "b.heic"])).toBe("2 fotos no se pudieron abrir. Guárdalas como JPG y prueba de nuevo.")
  })

  it("si algo falló al subir, solo dice que hay otras pegadas cuando las hay", () => {
    expect(unpastedNotice(1, 2, "es")).toBe("Una foto no se pudo subir. Las demás ya están en el álbum.")
    expect(unpastedNotice(3, 1, "es")).toBe("3 fotos no se pudieron subir. Las demás ya están en el álbum.")
    expect(unpastedNotice(1, 0, "es")).toBe("La foto no se pudo subir. Revisa tu conexión e inténtalo de nuevo.")
    expect(unpastedNotice(3, 0, "es")).toBe("Las fotos no se pudieron subir. Revisa tu conexión e inténtalo de nuevo.")
  })

  it("en inglés", () => {
    const july = photo({ id: "a", caption: "", takenOn: "2026-07-18" })
    expect(albumSubtitle([july], "en")).toBe("1 photo, since July 2026")
    expect(describePhoto(july, "en")).toBe("Photo from July 18, 2026")
    expect(en.paste(4)).toBe("Paste 4 photos")
    expect(en.partnerPasted("Ana", 1)).toBe("Ana pasted a photo")
    expect(unpastedNotice(1, 2, "en")).toBe("One photo couldn’t be uploaded. The rest are already in the album.")
  })
})
