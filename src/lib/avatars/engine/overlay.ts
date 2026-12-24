/** Lo que acompaña a cada avatar en la página: un botón invisible para tocarlo o arrastrarlo, y su globo de texto. */

import { textsNow } from "@/lib/i18n"
import { avatarLines } from "../lines"
import type { Role } from "../troupe"
import type { Actor } from "./actor"

/** cómo lo tocaron: un toque, lo soltaron lejos o lo soltaron junto a su pareja */
export type Touch = "toque" | "suelto" | "junto"

export interface TouchEvents {
  onLift(role: Role): void
  onTouch(role: Role, how: Touch): void
  /** ¿quedó al lado de su pareja? */
  isBesidePartner(role: Role): boolean
}

/** los muy grandes (el del taller) no se tocan: taparían la tarima */
const MAX_TOUCHABLE = 170
const DRAG_FROM = 8

export class Companion {
  dragging = false
  readonly #handle = Object.assign(document.createElement("button"), { className: "avatar-toca", type: "button", hidden: true })
  readonly #bubble = Object.assign(document.createElement("div"), { className: "avatar-globo" })
  readonly #text = document.createElement("p")
  #hush = 0
  #droppedAt = -Infinity

  constructor(
    layer: HTMLElement,
    private readonly actor: Actor,
    private readonly events: TouchEvents,
  ) {
    this.#bubble.setAttribute("role", "status")
    this.#bubble.append(this.#text)
    layer.append(this.#bubble, this.#handle)
    this.#listen()
  }

  set name(name: string) {
    this.#handle.setAttribute("aria-label", textsNow(avatarLines).greet(name))
  }

  say(text: string, seconds: number) {
    clearTimeout(this.#hush)
    this.#text.textContent = text
    this.#bubble.dataset.on = "true"
    this.#hush = window.setTimeout(() => this.quiet(), seconds * 1000)
  }
  quiet() {
    clearTimeout(this.#hush)
    delete this.#bubble.dataset.on
  }

  /** Los mantiene sobre el avatar. */
  follow() {
    const { actor } = this
    this.#handle.hidden = !actor.visible || actor.scale > MAX_TOUCHABLE
    if (!actor.visible) return this.quiet()

    const width = actor.scale * 1.2
    const height = actor.scale * (actor.seated ? 1.62 : 1.95)
    const feet = actor.top + (actor.space === "screen" ? scrollY : 0)
    Object.assign(this.#handle.style, {
      transform: `translate(${actor.x - width / 2}px, ${feet - height}px)`,
      width: `${width}px`,
      height: `${height}px`,
    })
    if (!this.#bubble.dataset.on) return
    // el globo no se sale por los lados: se corre y su pico sigue señalando al avatar
    const half = this.#text.offsetWidth / 2 + 10
    const x = Math.min(Math.max(actor.x, half), document.documentElement.clientWidth - half)
    const tip = Math.max(-half + 34, Math.min(half - 34, actor.x - x))
    this.#bubble.style.transform = `translate(${x}px, ${feet - height - 14}px)`
    this.#bubble.style.setProperty("--pico", `${tip}px`)
  }

  dispose() {
    clearTimeout(this.#hush)
    this.#handle.remove()
    this.#bubble.remove()
  }

  #listen() {
    const { actor, events } = this
    const handle = this.#handle
    let from: { x: number; y: number; actorX: number; actorY: number; seated: boolean } | null = null

    handle.addEventListener("pointerdown", ({ clientX, clientY, pointerId }) => {
      from = { x: clientX, y: clientY, actorX: actor.x, actorY: actor.y, seated: actor.seated }
      handle.setPointerCapture(pointerId)
    })
    handle.addEventListener("pointermove", ({ clientX, clientY }) => {
      if (!from) return
      const dx = clientX - from.x
      const dy = clientY - from.y
      if (!this.dragging && Math.hypot(dx, dy) > DRAG_FROM) {
        this.dragging = true
        events.onLift(actor.role)
        actor.seated = false
        void actor.do("flotar")
      }
      if (!this.dragging) return
      actor.x = from.actorX + dx
      actor.y = Math.min(from.actorY + dy, from.actorY)
    })
    const release = () => {
      const start = from
      from = null
      if (!start || !this.dragging) return
      this.dragging = false
      this.#droppedAt = performance.now()
      const how: Touch = events.isBesidePartner(actor.role) ? "junto" : "suelto"
      void actor.land(actor.x, start.actorY, start.actorY - actor.y).then((landed) => {
        if (!landed) return
        actor.seated = start.seated
        events.onTouch(actor.role, how)
      })
    }
    handle.addEventListener("pointerup", release)
    handle.addEventListener("pointercancel", release)
    handle.addEventListener("click", () => {
      if (performance.now() - this.#droppedAt > 300) events.onTouch(actor.role, "toque")
    })
  }
}
