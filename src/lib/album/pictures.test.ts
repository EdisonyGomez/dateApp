import { describe, expect, it, vi } from "vitest"
import type { Picture } from "./art/shapes"
import { PictureStore } from "./pictures"

const settle = () => new Promise((resolve) => setTimeout(resolve, 0))
const picture = (path: string) => ({ path }) as unknown as Picture

/** Carga de mentira: anota lo pedido y falla con las rutas que se le indiquen. */
const setUp = ({ broken = [] as string[], capacity = 10 } = {}) => {
  const asked: string[] = []
  const failing = new Set(broken)
  const onLoaded = vi.fn()
  const store = new PictureStore({
    capacity,
    onLoaded,
    load: async (path, local) => {
      asked.push(local ? `${path} (local)` : path)
      if (failing.has(path)) throw new Error("no se pudo")
      return picture(path)
    },
  })
  return { store, asked, onLoaded, failing }
}

describe("imágenes del álbum", () => {
  it("la primera vez no está; al cargar avisa y ya se puede dibujar", async () => {
    const { store, onLoaded } = setUp()
    expect(store.get("a")).toBeUndefined()
    await settle()
    expect(onLoaded).toHaveBeenCalledTimes(1)
    expect(store.get("a")).toEqual(picture("a"))
  })

  it("pedirla muchas veces la descarga una sola vez", async () => {
    const { store, asked } = setUp()
    store.get("a")
    store.get("a")
    await store.ready("a")
    store.get("a")
    expect(asked).toEqual(["a"])
  })

  it("una foto recién elegida sale del celular, sin volver a descargarla", async () => {
    const { store, asked } = setUp()
    store.keepLocal("a", new Blob())
    await store.ready("a")
    expect(asked).toEqual(["a (local)"])
  })

  it("si no carga, quien la espera sigue adelante y no se insiste en bucle", async () => {
    const { store, asked, onLoaded } = setUp({ broken: ["a"] })
    await store.ready("a")
    store.get("a")
    await settle()
    expect(asked).toEqual(["a"])
    expect(onLoaded).not.toHaveBeenCalled()
  })

  it("al volver la conexión se puede reintentar", async () => {
    const { store, failing } = setUp({ broken: ["a"] })
    await store.ready("a")
    failing.clear()
    store.retry()
    await store.ready("a")
    expect(store.get("a")).toEqual(picture("a"))
  })

  it("no guarda más de las que caben: suelta la que hace más que no se mira", async () => {
    const { store, asked } = setUp({ capacity: 2 })
    await store.ready("a")
    await store.ready("b")
    store.get("a")
    await store.ready("c")
    expect(store.get("a")).toBeDefined()
    asked.length = 0
    expect(store.get("b")).toBeUndefined()
    expect(asked).toEqual(["b"])
  })
})
