/**
 * Lo que la app les puede pedir a los avatares. La interfaz solo cuenta qué pasó ("se guardó
 * una carta"); quien implementa esto decide qué hacen. No depende de three: el motor se carga
 * aparte y, mientras llega o si el equipo no puede con el 3D, actúa `silentTroupe`.
 */

import type { FaceName, Feeling, MoveName } from "./engine/moves"
import type { FigureName } from "./engine/figures"
import type { Look, LookField } from "./look"

/** quien usa la app y su pareja */
export type Role = "me" | "partner"
export const ROLES = ["me", "partner"] as const

export type Names = Record<Role, string>

/* ───────── dónde ───────── */

/** Lugares en los que pueden estar. */
export type Zone = "casa" | "cartas" | "buscador" | "escritorio" | "taller" | "calendario"

/** "page": se mueve con el documento; "screen": fijo en la ventana. */
export type Space = "page" | "screen"

export interface Spot {
  x: number
  /** el piso (o el borde donde se sienta) */
  y: number
  seated?: boolean
  /** hacia dónde mira, en radianes */
  facing?: number
  act?: MoveName
  /** desde qué altura llega */
  from?: number
  /** tamaño respecto al de la escena */
  size?: number
  /** más atrás (−) o más adelante (+) */
  depth?: number
  /** si cambia, es otro lugar y vuelve a llegar desde arriba */
  key?: string
}

export interface Placement {
  /** píxeles por unidad: el muñeco mide ~1.9 */
  scale: number
  space?: Space
  spots: Record<Role, Spot | null>
}

/** La escena de papel: dónde están las cosas con las que interactúan. */
export interface Home extends Placement {
  bench: { x: number; y: number }
  mailbox: { x: number; top: number }
  /** hasta dónde pueden pasear */
  range: [from: number, to: number]
  night: boolean
}

/* ───────── qué ───────── */

export type PairScene = "abrazo" | "beso" | "baile" | "choque"

export interface Troupe {
  /** cómo se ven y se llaman; sin pareja vinculada, `partner` es null */
  cast(looks: Record<Role, Look | null>, names: Names): Promise<void>
  /** se prueba algo en el taller y lo luce */
  tryOn(look: Look, field: LookField | "todo"): Promise<void>

  /** Los lleva a un lugar. Si ya están ahí solo los acomoda, salvo con `again`. */
  place(zone: Zone, placement: Placement, again?: boolean): void
  leave(): void

  /** vida propia en la escena de papel */
  live(home: Home): void
  greet(home: Home): Promise<void>
  /** uno le hace algo al otro; se cumple cuando termina, o false si algo lo interrumpió */
  together(scene: PairScene, by: Role, text: string, home: Home): Promise<boolean>
  /** lleva la carta al buzón */
  deliver(home: Home, letter: { isPrivate: boolean; text: string; reply: string; onArrive?: () => void }): Promise<void>

  act(who: Role, move: MoveName, options?: { mood?: FaceName; thenRest?: boolean }): void
  say(who: Role, text: string, seconds?: number): void
  /** escribiendo: uno escribe y el otro se asoma */
  typing(): void
  /** corazones desde un punto de la página */
  hearts(x: number, y: number): void
  confetti(x: number, y: number): void
  turn(radians: number): void
  /** a qué miran */
  watch(element: Element | null): void
  dispose(): void
}

export const silentTroupe: Troupe = {
  cast: async () => {},
  tryOn: async () => {},
  place: () => {},
  leave: () => {},
  live: () => {},
  greet: async () => {},
  together: async () => true,
  deliver: async (_home, { onArrive }) => onArrive?.(),
  act: () => {},
  say: () => {},
  typing: () => {},
  hearts: () => {},
  confetti: () => {},
  turn: () => {},
  watch: () => {},
  dispose: () => {},
}

/* ───────── retratos ───────── */

export interface Shot {
  look: Look
  /** la cara con la que actúa ese ánimo; sin él, sereno */
  feeling?: Feeling
  /** [altura del centro, alto visible] en unidades del muñeco */
  frame?: [center: number, height: number]
  yaw?: number
}

/** Dibujan algo quieto en un lienzo normal. Devuelven cómo cancelar el pedido. */
export interface Portraits {
  /** un avatar */
  shoot(canvas: HTMLCanvasElement, shot: Shot): () => void
  /** una figura de adorno (figures.ts), parada en el borde de abajo del lienzo */
  figure(canvas: HTMLCanvasElement, name: FigureName): () => void
  dispose(): void
}
