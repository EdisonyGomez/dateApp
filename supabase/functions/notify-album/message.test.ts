import { describe, expect, it } from "vitest"
import { albumMessage as messageIn } from "./message.ts"

type News = Parameters<typeof messageIn>[0]
const albumMessage = (news: Omit<News, "language">) => messageIn({ ...news, language: "es" })

describe("aviso de fotos nuevas", () => {
  it("dice quién pegó, cuántas y en qué álbum", () => {
    expect(albumMessage({ author: "Ana", album: "Tú y yo", count: 3 }).title).toBe("Ana pegó 3 fotos en Tú y yo")
    expect(albumMessage({ author: "Ana", album: "Juntitos", count: 1 }).title).toBe("Ana pegó una foto en Juntitos")
  })

  it("si el perfil no tiene nombre sigue sonando natural", () => {
    expect(albumMessage({ author: " ", album: "Juntitos", count: 2 }).title).toBe("Tu pareja pegó 2 fotos en Juntitos")
  })

  it("llega en el idioma de quien lo recibe", () => {
    const inEnglish = (author: string, count: number) => messageIn({ author, album: "Juntitos", count, language: "en" }).title
    expect(inEnglish("Ana", 3)).toBe("Ana added 3 photos to Juntitos")
    expect(inEnglish("", 1)).toBe("Your partner added a photo to Juntitos")
  })

  it("al tocarlo abre el álbum, y un aviso nuevo reemplaza al anterior", () => {
    const first = albumMessage({ author: "Ana", album: "Juntitos", count: 1 })
    const second = albumMessage({ author: "Ana", album: "Juntitos", count: 5 })
    expect(first.url).toBe("/?tab=album")
    expect(first.tag).toBe(second.tag)
  })

  it.each([0, -1, 1.5, 9999, NaN])("una cantidad sin sentido (%s) no se anuncia", (count) => {
    expect(() => albumMessage({ author: "Ana", album: "Juntitos", count })).toThrow()
  })
})
