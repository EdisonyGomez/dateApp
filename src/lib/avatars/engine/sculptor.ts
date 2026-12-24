/** Taller de mallas: pide cada pieza una sola vez y la guarda lista para usar. */

import { BufferAttribute, BufferGeometry } from "three"
import type { MeshData } from "./sdf"
import { partKey, type Part } from "./shapes"

export type Carve = (part: Part) => Promise<MeshData>

const toGeometry = ({ position, normal, index }: MeshData): BufferGeometry => {
  const geometry = new BufferGeometry()
  geometry.setAttribute("position", new BufferAttribute(position, 3))
  geometry.setAttribute("normal", new BufferAttribute(normal, 3))
  geometry.setIndex(new BufferAttribute(index, 1))
  return geometry
}

export class Sculptor {
  #ready = new Map<string, BufferGeometry>()
  #working = new Map<string, Promise<void>>()

  constructor(private readonly carve: Carve) {}

  has(parts: Part[]): boolean {
    return parts.every((part) => this.#ready.has(partKey(part)))
  }

  async load(parts: Part[]): Promise<void> {
    await Promise.all(parts.map((part) => this.#loadOne(part)))
  }

  /** Solo después de `load`. */
  mold(part: Part): BufferGeometry {
    const geometry = this.#ready.get(partKey(part))
    if (!geometry) throw new Error(`falta esculpir ${partKey(part)}`)
    return geometry
  }

  /** Libera la memoria de la tarjeta gráfica; las mallas quedan y se vuelven a subir si hacen falta. */
  release() {
    this.#ready.forEach((geometry) => geometry.dispose())
  }

  #loadOne(part: Part): Promise<void> | undefined {
    const key = partKey(part)
    if (this.#ready.has(key)) return undefined
    let work = this.#working.get(key)
    if (!work) {
      work = this.carve(part)
        .then((mesh) => void this.#ready.set(key, toGeometry(mesh)))
        .finally(() => this.#working.delete(key))
      this.#working.set(key, work)
    }
    return work
  }
}
