/** Dónde se esculpe: en workers si se puede y, si no, aquí mismo, de a una pieza por turno. */

import { sculpt, type MeshData } from "./sdf"
import type { Carve } from "./sculptor"
import { recipeOf, type Part } from "./shapes"

const breathe = () => new Promise((resolve) => setTimeout(resolve, 0))

let queue: Promise<unknown> = Promise.resolve()
const carveHere: Carve = (part) => {
  const turn = queue.then(breathe).then(() => {
    const { solid, min, max, cell } = recipeOf(part)
    return sculpt(solid, min, max, cell)
  })
  queue = turn.catch(() => undefined)
  return turn
}

interface Order {
  part: Part
  done(mesh: MeshData): void
}

/** Un worker con sus pedidos pendientes; si se cae, los termina el hilo principal. */
class Workshop {
  #orders = new Map<number, Order>()
  #worker: Worker | null

  constructor() {
    this.#worker = new Worker(new URL("./carve.worker.ts", import.meta.url), { type: "module" })
    this.#worker.onmessage = ({ data: { id, mesh } }: MessageEvent<{ id: number; mesh: MeshData }>) => {
      this.#orders.get(id)?.done(mesh)
      this.#orders.delete(id)
    }
    this.#worker.onerror = (event) => {
      console.warn("El taller de avatares sigue sin worker:", event.message)
      this.#worker?.terminate()
      this.#worker = null
      for (const { part, done } of this.#orders.values()) void carveHere(part).then(done)
      this.#orders.clear()
    }
  }

  get pending() {
    return this.#orders.size
  }

  carve(id: number, part: Part): Promise<MeshData> {
    if (!this.#worker) return carveHere(part)
    return new Promise((done) => {
      this.#orders.set(id, { part, done })
      this.#worker!.postMessage({ id, part })
    })
  }
}

const MAX_WORKERS = 2
let workshops: Workshop[] | null = null
let nextId = 0

const open = (): Workshop[] => {
  try {
    const spare = Math.max(1, (navigator.hardwareConcurrency ?? 2) - 1)
    return Array.from({ length: Math.min(MAX_WORKERS, spare) }, () => new Workshop())
  } catch {
    return []
  }
}

export const carve: Carve = (part) => {
  workshops ??= open()
  if (!workshops.length) return carveHere(part)
  const idlest = workshops.reduce((a, b) => (b.pending < a.pending ? b : a))
  return idlest.carve(nextId++, part)
}
