/**
 * Dirige el álbum abierto: qué página se mira y el estreno de las fotos recién
 * pegadas. Habla con una vista cualquiera (3D o plana) a través de BookView.
 */

import { CLOSED, next, openAt, previous, type BookPosition, type BookShape } from "./navigation"
import { planPasting, type Page, type PastingStop } from "./pages"
import { MAX_ANIMATED, pastingSpeed } from "./pasting"

export interface BookView {
  /** se cumple cuando la página ya está a la vista */
  show(position: BookPosition): Promise<void>
  /** anima la foto hasta su lugar; se cumple cuando quedó pegada */
  paste(photoId: string, page: number, speed: number): Promise<void>
  /** termina ya la animación en curso */
  finishPasting(): void
  /** vuelve a dibujar las páginas con el estado actual */
  refresh(): void
}

export interface BookState {
  pages: Page[]
  position: BookPosition
  spread: boolean
  /** hay un estreno en curso */
  revealing: boolean
  /** fotos que aún no se dibujan en su página porque las están pegando */
  hidden: ReadonlySet<string>
}

const NONE: ReadonlySet<string> = new Set()

export class BookController {
  state: BookState
  private view: BookView | null = null
  private listeners = new Set<() => void>()
  /** fotos por estrenar en cuanto estén en el álbum y haya vista */
  private queued: string[] = []

  constructor(pages: Page[]) {
    this.state = { pages, position: CLOSED, spread: true, revealing: false, hidden: NONE }
  }

  /* ───────── suscripción ───────── */

  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => void this.listeners.delete(listener)
  }

  private set(change: Partial<BookState>) {
    this.state = { ...this.state, ...change }
    this.view?.refresh()
    this.listeners.forEach((listener) => listener())
  }

  private get shape(): BookShape {
    return { pages: this.state.pages.length, spread: this.state.spread }
  }

  /* ───────── vista ───────── */

  attach(view: BookView, spread: boolean) {
    this.view = view
    this.set({ spread })
    void view.show(this.state.position)
    this.startQueued()
  }

  /** Algo que se dibuja cambió sin que cambien las páginas (el nombre, una imagen que cargó). */
  redraw = () => this.view?.refresh()

  detach() {
    this.skipReveal()
    this.view = null
  }

  setSpread(spread: boolean) {
    if (spread === this.state.spread) return
    this.set({ spread })
    void this.view?.show(this.state.position)
  }

  setPages(pages: Page[]) {
    const { position } = this.state
    const kept = position.open ? openAt(position.page, { ...this.shape, pages: pages.length }) : position
    // se esconden en el mismo cambio en que llegan: no se ven ni un instante antes de tiempo
    const stops = this.takeQueued(pages)
    const hidden = stops.length ? new Set(stops.flatMap((stop) => stop.photoIds)) : this.state.hidden
    this.set({ pages, position: kept, hidden })
    if (stops.length) void this.play(stops)
    else if (kept.page !== position.page) void this.view?.show(kept)
  }

  /* ───────── hojear ───────── */

  next = () => this.moveTo(next(this.state.position, this.shape))
  previous = () => this.moveTo(previous(this.state.position, this.shape))
  goTo = (page: number) => this.moveTo(openAt(page, this.shape))

  private moveTo(position: BookPosition) {
    if (this.state.revealing || position === this.state.position) return
    this.set({ position })
    void this.view?.show(position)
  }

  /* ───────── estreno ───────── */

  reveal(photoIds: string[]) {
    this.queued.push(...photoIds)
    if (this.state.revealing) this.set({ hidden: new Set([...this.state.hidden, ...photoIds]) })
    else this.startQueued()
  }

  skipReveal = () => {
    if (!this.state.revealing) return
    this.queued = []
    this.set({ revealing: false, hidden: NONE })
    this.view?.finishPasting()
  }

  private startQueued() {
    const stops = this.takeQueued(this.state.pages)
    if (stops.length === 0) return
    this.set({ hidden: new Set(stops.flatMap((stop) => stop.photoIds)) })
    void this.play(stops)
  }

  /** Saca de la cola lo que ya se puede mostrar, hasta el tope de una tanda. */
  private takeQueued(pages: Page[]): PastingStop[] {
    if (!this.view || this.state.revealing || this.queued.length === 0) return []
    const ready = planPasting(pages, this.queued)
    if (ready.length === 0) return []
    this.queued = []
    let left = MAX_ANIMATED
    return ready.flatMap(({ page, photoIds }) => {
      const animated = photoIds.slice(0, left)
      left -= animated.length
      return animated.length ? [{ page, photoIds: animated }] : []
    })
  }

  private async play(stops: PastingStop[]) {
    const { view } = this
    if (!view) return
    this.set({ revealing: true })
    let index = 0
    for (const { page, photoIds } of stops) {
      const position = openAt(page, this.shape)
      this.set({ position })
      await view.show(position)
      for (const photoId of photoIds) {
        if (!this.state.revealing) return // lo saltaron
        await view.paste(photoId, page, pastingSpeed(index++))
        if (!this.state.revealing) return
        this.set({ hidden: new Set([...this.state.hidden].filter((id) => id !== photoId)) })
      }
    }
    this.set({ revealing: false, hidden: NONE })
    this.startQueued() // por si llegó otra tanda mientras tanto
  }
}
