import { beforeEach, describe, expect, it } from "vitest"
import type { AlbumPhoto } from "./types"
import { pastePhotos, takeOutPhoto, type NewAlbumPhoto, type PhotoDraft } from "./usecases"
import { photo } from "./testPhotos"

/** Álbum en memoria: se comporta como Supabase, con fallas a pedido. */
class FakeAlbum {
  files = new Set<string>()
  photos: AlbumPhoto[] = []
  notices: number[] = []
  failingFiles = new Set<string>()
  databaseDown = false
  pushDown = false
  uploading = 0
  busiest = 0

  upload = async (file: File) => {
    this.busiest = Math.max(this.busiest, ++this.uploading)
    await new Promise((resolve) => setTimeout(resolve, 1))
    this.uploading--
    if (this.failingFiles.has(file.name)) throw new Error("sin conexión")
    this.files.add(file.name)
    return file.name
  }
  remove = async (paths: string[]) => paths.forEach((path) => this.files.delete(path))
  addPhotos = async (rows: NewAlbumPhoto[]) => {
    if (this.databaseDown) throw new Error("base de datos caída")
    const added = rows.map((row, i) => photo({ ...row, id: `id${this.photos.length + i}` }))
    this.photos.push(...added)
    return added
  }
  removePhoto = async (id: string) => {
    if (this.databaseDown) throw new Error("base de datos caída")
    this.photos = this.photos.filter((p) => p.id !== id)
  }
  photosPasted = async (count: number) => {
    if (this.pushDown) throw new Error("sin push")
    this.notices.push(count)
  }

  get deps() {
    return { files: this, records: this, partner: this }
  }
}

const draft = (name: string, over: Partial<PhotoDraft> = {}): PhotoDraft => ({
  key: name,
  photo: new File(["foto"], `${name}.webp`),
  thumb: new File(["mini"], `${name}-mini.webp`),
  width: 1200,
  height: 900,
  takenOn: "2026-07-18",
  caption: "",
  ...over,
})

let album: FakeAlbum
beforeEach(() => {
  album = new FakeAlbum()
})

describe("pegar fotos", () => {
  it("cada foto queda en el álbum con sus archivos, su fecha y su texto", async () => {
    await pastePhotos([draft("playa", { caption: "  Arena hasta en los zapatos " })], { alreadyInAlbum: 0 }, album.deps)

    expect(album.photos).toHaveLength(1)
    expect(album.photos[0]).toMatchObject({
      path: "playa.webp",
      thumbPath: "playa-mini.webp",
      width: 1200,
      height: 900,
      takenOn: "2026-07-18",
      caption: "Arena hasta en los zapatos",
    })
  })

  it("la decoración sigue el ritmo de las que ya había", async () => {
    const together = await pastePhotos([draft("a"), draft("b"), draft("c")], { alreadyInAlbum: 0 }, album.deps)
    const later = await pastePhotos([draft("d")], { alreadyInAlbum: 2 }, new FakeAlbum().deps)
    expect(later.pasted[0].frame).toBe(together.pasted[2].frame)
  })

  it("si una no sube, las demás se pegan y esa vuelve para reintentar", async () => {
    album.failingFiles.add("b.webp")
    const drafts = [draft("a"), draft("b"), draft("c")]
    const { pasted, failed } = await pastePhotos(drafts, { alreadyInAlbum: 0 }, album.deps)

    expect(pasted.map((p) => p.path)).toEqual(["a.webp", "c.webp"])
    expect(failed).toEqual([drafts[1]])
  })

  it("si falla solo la miniatura, no queda la foto grande suelta", async () => {
    album.failingFiles.add("a-mini.webp")
    await pastePhotos([draft("a")], { alreadyInAlbum: 0 }, album.deps)
    expect(album.files.size).toBe(0)
  })

  it("si ninguna sube, no se guarda ni se avisa nada", async () => {
    album.failingFiles.add("a.webp")
    const { pasted, failed } = await pastePhotos([draft("a")], { alreadyInAlbum: 0 }, album.deps)
    expect([pasted.length, failed.length, album.notices.length]).toEqual([0, 1, 0])
  })

  it("si no se puede guardar, borra lo que subió y lo dice", async () => {
    album.databaseDown = true
    await expect(pastePhotos([draft("a"), draft("b")], { alreadyInAlbum: 0 }, album.deps)).rejects.toThrow("base de datos caída")
    expect(album.files.size).toBe(0)
  })

  it("avisa a la pareja una sola vez por tanda, con la cantidad", async () => {
    await pastePhotos([draft("a"), draft("b"), draft("c")], { alreadyInAlbum: 0 }, album.deps)
    expect(album.notices).toEqual([3])
  })

  it("que falle el aviso no arruina la tanda", async () => {
    album.pushDown = true
    const { pasted } = await pastePhotos([draft("a")], { alreadyInAlbum: 0 }, album.deps)
    expect(pasted).toHaveLength(1)
  })

  it("informa el avance hasta terminar y no satura la conexión del celular", async () => {
    const seen: number[] = []
    const drafts = Array.from({ length: 9 }, (_, i) => draft(`f${i}`))
    await pastePhotos(drafts, { alreadyInAlbum: 0, onProgress: (done) => seen.push(done) }, album.deps)

    expect(seen).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9])
    expect(album.busiest).toBeLessThanOrEqual(6) // 3 fotos a la vez, cada una con su miniatura
  })
})

describe("quitar una foto", () => {
  it("la saca del álbum y borra sus dos archivos", async () => {
    const { pasted } = await pastePhotos([draft("a"), draft("b")], { alreadyInAlbum: 0 }, album.deps)
    await takeOutPhoto(pasted[0], album.deps)

    expect(album.photos.map((p) => p.path)).toEqual(["b.webp"])
    expect([...album.files].sort()).toEqual(["b-mini.webp", "b.webp"])
  })

  it("si no se pudo sacar, los archivos siguen ahí", async () => {
    const { pasted } = await pastePhotos([draft("a")], { alreadyInAlbum: 0 }, album.deps)
    album.databaseDown = true
    await expect(takeOutPhoto(pasted[0], album.deps)).rejects.toThrow()
    expect(album.files.size).toBe(2)
  })
})
