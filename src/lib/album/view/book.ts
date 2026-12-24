/**
 * Contrato entre el álbum y quien lo dibuja. Hay dos vistas, la 3D y la plana; la
 * pantalla usa cualquiera de las dos sin distinguirlas.
 */

import type { CoverDesign, PageContext } from "../art/pageArt"
import type { Mascot } from "../art/mascots"
import type { BookState, BookView } from "../bookController"
import type { Viewport } from "../framing"
import type { AlbumPhoto } from "../types"

/** De dónde saca la vista lo que tiene que dibujar. */
export interface BookSource {
  state(): BookState
  context(): PageContext
  cover(): CoverDesign
  /** se cumple cuando la imagen de esa foto ya se puede dibujar (o no se pudo cargar) */
  imageReady(photo: AlbumPhoto): Promise<void>
  /** quién pega la foto */
  mascotOf(photo: AlbumPhoto): Mascot
}

export interface PageHit {
  page: number
  /** de 0 a 1, con (0, 0) arriba a la izquierda */
  u: number
  v: number
}

export type Side = "left" | "right"

export interface BookEvents {
  onTap(hit: PageHit | null, side: Side): void
  onSwipe(direction: "next" | "previous"): void
  /** la vista no puede seguir (por ejemplo, el celular soltó el contexto WebGL) */
  onFailure(): void
}

export interface MountedBook extends BookView {
  resize(viewport: Viewport): void
  dispose(): void
}

export type BookFactory = (host: HTMLElement, source: BookSource, events: BookEvents) => MountedBook
