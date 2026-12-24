/** La mariposa con alas de corazón: papel doblado por la mitad que se posa en un avatar y luego en el otro. */

import { halfHeartPath } from "@/lib/paper"
import type { Actor } from "./actor"
import { Flight } from "./flight"

const SVG = "http://www.w3.org/2000/svg"
/** alturas de la coronilla, en unidades del avatar */
const CROWN = 1.93
const CROWN_SEATED = 1.6
const MAX_TILT = 74

const drawing = (name: string, viewBox: string, shapes: string) => {
  const svg = document.createElementNS(SVG, "svg")
  svg.setAttribute("class", name)
  svg.setAttribute("viewBox", viewBox)
  svg.innerHTML = shapes
  return svg
}
const wing = (side: 1 | -1) =>
  drawing(
    `mariposa-ala mariposa-ala--${side < 0 ? "izquierda" : "derecha"}`,
    side < 0 ? "-58 -48 60 98" : "-2 -48 60 98",
    `<path d="${halfHeartPath(44, side)}"/><path d="${halfHeartPath(20, side)}" transform="translate(${side * 10} -6)"/>`,
  )
const antennae = () =>
  drawing(
    "mariposa-antenas",
    "-24 -54 48 56",
    `<path d="M-1 0C-1-24-5-40-13-46M1 0C1-24 5-40 13-46"/><circle cx="-14" cy="-47" r="4"/><circle cx="14" cy="-47" r="4"/>`,
  )

export class Butterfly {
  readonly #body = Object.assign(document.createElement("div"), { className: "mariposa" })
  readonly #wings = [wing(-1), wing(1)]
  readonly #flight = new Flight()

  constructor(layer: HTMLElement) {
    this.#body.setAttribute("aria-hidden", "true")
    this.#body.append(antennae(), ...this.#wings)
    this.#body.hidden = true
    layer.append(this.#body)
  }

  /** Por dónde va mientras vuela, en píxeles de la página; null si está posada o escondida. */
  get flyingAt(): { x: number; y: number } | null {
    return this.#body.hidden || this.#flight.resting ? null : this.#flight
  }

  follow(seconds: number, actors: Actor[]) {
    const hosts = actors.filter(({ visible }) => visible)
    this.#body.hidden = hosts.length === 0
    if (hosts.length === 0) return

    const flight = this.#flight
    flight.update(
      seconds,
      hosts.map(({ x, top, scale, seated, space, role }) => ({
        x: x + (role === "me" ? 0.3 : -0.3) * scale,
        y: top + (space === "screen" ? scrollY : 0) - (seated ? CROWN_SEATED : CROWN) * scale,
      })),
    )
    const size = Math.min(Math.max(hosts[0].scale * 0.4, 24), 46)
    const lean = flight.lean * 22 + (flight.resting ? 12 : 0)
    this.#body.style.transform = `translate(${flight.x}px, ${flight.y}px) rotate(${lean}deg) scale(${size / 40})`
    this.#wings.forEach((element, i) => {
      element.style.transform = `rotateY(${(i ? -1 : 1) * (8 + flight.wings * (MAX_TILT - 8))}deg)`
    })
  }

  dispose() {
    this.#body.remove()
  }
}
