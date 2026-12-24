/**
 * Imágenes listas para dibujar en las páginas. Pide cada una una sola vez y suelta
 * las que hace rato no se miran, para no llenar la memoria del celular.
 */

import type { Picture } from "./art/shapes"

interface Options {
  capacity: number
  /** `local` = el archivo, si la foto se acaba de elegir en este dispositivo */
  load(path: string, local?: Blob): Promise<Picture>
  onLoaded(): void
}

export class PictureStore {
  /** en orden de uso: la primera es la que hace más que no se mira */
  private loaded = new Map<string, Picture>()
  private pending = new Map<string, Promise<void>>()
  private failed = new Set<string>()
  private local = new Map<string, Blob>()

  constructor(private options: Options) {}

  /** La imagen, o undefined mientras carga; pedirla ya la pone a cargar. */
  get(path: string): Picture | undefined {
    const picture = this.loaded.get(path)
    if (picture) {
      this.loaded.delete(path)
      this.loaded.set(path, picture)
    } else if (!this.failed.has(path)) void this.ready(path)
    return picture
  }

  /** Se cumple cuando ya se puede dibujar, o cuando se sabe que no se va a poder. */
  ready(path: string): Promise<void> {
    if (this.loaded.has(path) || this.failed.has(path)) return Promise.resolve()
    const running = this.pending.get(path) ?? this.load(path)
    this.pending.set(path, running)
    return running
  }

  keepLocal(path: string, file: Blob) {
    this.local.set(path, file)
  }

  /** Vuelve a intentar las que fallaron, la próxima vez que se pidan. */
  retry() {
    this.failed.clear()
  }

  private async load(path: string) {
    try {
      const picture = await this.options.load(path, this.local.get(path))
      this.local.delete(path)
      this.loaded.set(path, picture)
      if (this.loaded.size > this.options.capacity) this.loaded.delete(this.loaded.keys().next().value!)
      this.pending.delete(path)
      this.options.onLoaded()
    } catch (error) {
      console.error("No se pudo cargar una foto del álbum:", error)
      this.pending.delete(path)
      this.failed.add(path)
    }
  }
}
