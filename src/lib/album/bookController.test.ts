import { beforeEach, describe, expect, it } from "vitest"
import { BookController, type BookView } from "./bookController"
import type { BookPosition } from "./navigation"
import { buildPages } from "./pages"
import { photos } from "./testPhotos"

/** Vista de mentira: anota qué se vio y deja cada animación en pausa hasta que se le diga. */
class FakeView implements BookView {
  shown: BookPosition[] = []
  pasted: { photoId: string; page: number; speed: number; hiddenBefore: string[] }[] = []
  controller!: BookController
  private finishCurrent: (() => void) | null = null
  manual = false

  async show(position: BookPosition) {
    this.shown.push(position)
  }
  paste(photoId: string, page: number, speed: number) {
    this.pasted.push({ photoId, page, speed, hiddenBefore: [...this.controller.state.hidden] })
    return new Promise<void>((resolve) => {
      if (this.manual) this.finishCurrent = resolve
      else resolve()
    })
  }
  finishPasting() {
    this.finishCurrent?.()
  }
  refresh() {}
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 0))

let view: FakeView
let book: BookController

const start = (photoCount: number) => {
  view = new FakeView()
  book = new BookController(buildPages(photos(photoCount)))
  view.controller = book
  book.attach(view, true)
}

beforeEach(() => start(8))

describe("hojear", () => {
  it("abre, avanza y vuelve a cerrar", () => {
    book.next()
    book.next()
    book.previous()
    book.previous()
    expect(view.shown.slice(-4)).toEqual([
      { open: true, page: 0 },
      { open: true, page: 1 },
      { open: true, page: 0 },
      { open: false, page: 0 },
    ])
  })

  it("si quitan fotos y sobra la página abierta, se queda en la última", () => {
    book.goTo(7)
    book.setPages(buildPages(photos(1)))
    expect(book.state.position).toEqual({ open: true, page: 3 })
  })

  it("avisa a quien lo escucha cuando cambia", () => {
    let calls = 0
    const stop = book.subscribe(() => calls++)
    book.next()
    expect(calls).toBeGreaterThan(0)
    stop()
    const before = calls
    book.next()
    expect(calls).toBe(before)
  })
})

describe("estrenar fotos recién pegadas", () => {
  it("abre cada página y las pone una por una, en el orden del álbum", async () => {
    book.reveal(["f3", "f1", "f2"])
    await settle()
    expect(view.pasted.map(({ photoId, page }) => [photoId, page])).toEqual([["f1", 1], ["f2", 2], ["f3", 2]])
    expect(view.shown.map((position) => position.page)).toContain(1)
  })

  it("una foto no se ve en la página hasta que la ponen", async () => {
    book.reveal(["f2", "f3"])
    await settle()
    expect(view.pasted.map((p) => p.hiddenBefore)).toEqual([["f2", "f3"], ["f3"]])
    expect(book.state.hidden.size).toBe(0)
    expect(book.state.revealing).toBe(false)
  })

  it("espera a que las fotos lleguen al álbum", async () => {
    start(2)
    book.reveal(["f3"])
    await settle()
    expect(view.pasted).toEqual([])

    book.setPages(buildPages(photos(3)))
    await settle()
    expect(view.pasted.map((p) => p.photoId)).toEqual(["f3"])
  })

  it("en ningún momento aparece la foto antes de su animación", () => {
    start(2)
    book.reveal(["f3"])
    const seen: boolean[] = []
    book.subscribe(() => seen.push(book.state.pages.length > 4 && !book.state.hidden.has("f3")))
    view.manual = true
    book.setPages(buildPages(photos(3)))
    expect(seen).not.toContain(true)
  })

  it("en tandas grandes anima las primeras seis, cada vez más rápido, y las demás ya están puestas", async () => {
    start(20)
    book.reveal(photos(20).map((p) => p.id))
    expect(book.state.hidden.size).toBe(6)
    await settle()
    expect(view.pasted).toHaveLength(6)
    expect(view.pasted[5].speed).toBeGreaterThan(view.pasted[0].speed)
  })

  it("tocar para saltar deja todo puesto de inmediato", async () => {
    view.manual = true
    book.reveal(["f1", "f2", "f3"])
    await settle()
    expect(book.state.revealing).toBe(true)

    book.skipReveal()
    await settle()
    expect(book.state.hidden.size).toBe(0)
    expect(book.state.revealing).toBe(false)
    expect(view.pasted).toHaveLength(1)
  })

  it("mientras se pega no se puede pasar la página", async () => {
    view.manual = true
    book.reveal(["f1"])
    await settle()
    book.next()
    expect(book.state.position.page).toBe(1)
  })

  it("sin vista todavía (el 3D sigue cargando) espera a que haya dónde mostrarlo", async () => {
    book.detach()
    book.reveal(["f1"])
    await settle()
    expect(view.pasted).toEqual([])
    book.attach(view, true)
    await settle()
    expect(view.pasted.map((p) => p.photoId)).toEqual(["f1"])
  })

  it("si la pantalla se cierra a mitad del estreno, nada queda escondido", async () => {
    view.manual = true
    book.reveal(["f1", "f2"])
    await settle()
    book.detach()
    await settle()
    expect(book.state.hidden.size).toBe(0)
    expect(book.state.revealing).toBe(false)
  })

  it("lo que llega mientras se estrena otra foto no se ve hasta que le toca", async () => {
    view.manual = true
    book.reveal(["f1"])
    await settle()
    book.reveal(["f5"])
    expect([...book.state.hidden].sort()).toEqual(["f1", "f5"])
    view.finishPasting()
    await settle()
    expect(view.pasted.map((p) => p.photoId)).toEqual(["f1", "f5"])
    expect([...book.state.hidden]).toEqual(["f5"])
  })

  it("saltar también vale para lo que estaba en espera", async () => {
    view.manual = true
    book.reveal(["f1"])
    await settle()
    book.reveal(["f5"])
    book.skipReveal()
    await settle()
    expect(book.state.hidden.size).toBe(0)
    book.setPages(buildPages(photos(9)))
    await settle()
    expect(view.pasted.map((p) => p.photoId)).toEqual(["f1"])
  })
})
