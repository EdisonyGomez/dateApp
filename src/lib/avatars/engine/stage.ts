/**
 * Lienzo transparente sobre toda la página: 1 unidad = 1 píxel. Se mueve con el documento
 * y no con la ventana, por eso los avatares no tiemblan al desplazarse.
 */

import { Mesh, OrthographicCamera, Scene, WebGLRenderer } from "three"
import type { Space } from "../troupe"
import type { Actor } from "./actor"
import type { Avatar } from "./avatar"
import type { Sculptor } from "./sculptor"
import { solid, Toon } from "./toon"

/** margen arriba y abajo de la ventana: da tiempo de reubicar el lienzo al desplazarse */
const MARGIN = 140
const SLOW_FRAME = 40
const PATIENCE = 90

export interface Performer extends Actor {
  readonly puppet: Avatar
}

export interface Burst {
  count?: number
  colors?: string[]
  size?: number
  /** velocidad de subida y apertura, en px/s */
  up?: number
  spread?: number
  space?: Space
  /** segundos entre uno y otro */
  every?: number
}

interface Bit {
  mesh: Mesh
  x: number
  y: number
  vx: number
  vy: number
  age: number
  life: number
  size: number
  tumble: number
  space: Space
}

export interface StageOptions {
  /** movimiento reducido: sin partículas ni animación */
  still: boolean
  /** equipo modesto: menos píxeles desde el principio */
  economy: boolean
  /** se perdió o volvió el contexto de WebGL */
  onAvailable(available: boolean): void
}

export class Stage {
  readonly canvas = document.createElement("canvas")
  readonly #renderer: WebGLRenderer
  readonly #scene = new Scene()
  readonly #camera = new OrthographicCamera(0, 1, 0, -1, -3000, 3000)
  readonly #performers = new Set<Performer>()
  readonly #bits = new Set<Bit>()
  readonly #spare: Mesh[] = []
  readonly #events = new AbortController()

  #height = 0
  #dirty = true
  #lost = false
  #pixelRatio: number
  /** posición del lienzo en la página, y el desplazamiento con el que se calculó */
  #top = 0
  #anchor = -1
  #fixed = false
  #previous = 0
  #average = 0
  #slowFrames = 0

  constructor(
    private readonly sculptor: Sculptor,
    private readonly options: StageOptions,
  ) {
    this.canvas.className = "avatares-lienzo"
    this.canvas.setAttribute("aria-hidden", "true")
    // en monitores normales se dibuja más grande y se reduce: a tamaño real la línea de tinta se ve dentada
    this.#pixelRatio = options.economy ? 1 : Math.min(Math.max(devicePixelRatio, 1.5), 2)
    this.#renderer = new WebGLRenderer({ canvas: this.canvas, alpha: true, antialias: true, powerPreference: "low-power" })
    this.#renderer.setClearColor(0, 0)

    const { signal } = this.#events
    addEventListener("resize", () => (this.#dirty = true), { signal })
    const lost = (value: boolean) => {
      this.#lost = value
      options.onAvailable(!value)
    }
    this.canvas.addEventListener("webglcontextlost", (event) => (event.preventDefault(), lost(true)), { signal })
    this.canvas.addEventListener("webglcontextrestored", () => lost(false), { signal })
  }

  add(performer: Performer) {
    this.#performers.add(performer)
    this.#scene.add(performer.puppet.root)
  }
  remove(performer: Performer) {
    this.#performers.delete(performer)
    performer.puppet.dispose()
  }

  get empty() {
    return this.#bits.size === 0 && ![...this.#performers].some(({ visible }) => visible)
  }
  /** ¿alguien se está moviendo? si no, basta con la mitad de los cuadros */
  get awake() {
    return this.#bits.size > 0 || [...this.#performers].some(({ visible, busy }) => visible && busy)
  }

  /** Corazones que salen de un punto. */
  burst(x: number, y: number, options: Burst = {}) {
    const { count = 6, colors = HEARTS, size = 11, up = 120, spread = 60, space = "page", every = 0 } = options
    if (this.options.still || !this.sculptor.has([["heart"]])) return
    for (let i = 0; i < count; i++) {
      const mesh = this.#spare.pop() ?? solid(this.sculptor.mold(["heart"]), new Toon(), 0.1)
      ;(mesh.material as Toon).wear({ color: colors[i % colors.length] })
      mesh.visible = false
      this.#scene.add(mesh)
      this.#bits.add({
        mesh,
        space,
        x: x + (Math.random() - 0.5) * spread * 0.4,
        y,
        vx: (Math.random() - 0.5) * spread,
        vy: -up * (0.7 + Math.random() * 0.6),
        age: -i * every,
        life: 1.3 + Math.random() * 0.6,
        size: size * (0.7 + Math.random() * 0.6),
        tumble: Math.random() * 6,
      })
    }
  }

  frame(now: number) {
    const dt = Math.min((now - this.#previous) / 1000, 0.05)
    this.#watchSpeed(now - this.#previous)
    this.#previous = now
    if (this.#lost) return
    if (this.#dirty) this.#fit()
    this.#follow()

    for (const actor of this.#performers) {
      actor.update(dt, this.options.still)
      actor.puppet.root.position.set(actor.x, this.#toScene(actor.top, actor.space), actor.z)
    }
    for (const bit of this.#bits) this.#float(bit, dt)
    this.#renderer.render(this.#scene, this.#camera)
  }

  dispose() {
    this.#events.abort()
    for (const performer of this.#performers) this.remove(performer)
    for (const mesh of [...this.#spare, ...[...this.#bits].map((bit) => bit.mesh)]) (mesh.material as Toon).dispose()
    this.#renderer.dispose()
    this.#renderer.forceContextLoss()
    this.canvas.remove()
  }

  /* ───────── por dentro ───────── */

  #fit() {
    const width = document.documentElement.clientWidth
    this.#height = innerHeight + MARGIN * 2
    this.#renderer.setPixelRatio(this.#pixelRatio)
    this.#renderer.setSize(width, this.#height, false)
    Object.assign(this.canvas.style, { width: `${width}px`, height: `${this.#height}px` })
    this.#camera.right = width
    this.#camera.bottom = -this.#height
    this.#camera.updateProjectionMatrix()
    this.#dirty = false
    this.#anchor = -1
  }

  /** Si todos están sobre algo fijo, el lienzo también se queda fijo. */
  #follow() {
    const shown = [...this.#performers].filter(({ visible }) => visible)
    const fixed = shown.length > 0 && shown.every(({ space }) => space === "screen")
    if (fixed !== this.#fixed) {
      this.#fixed = fixed
      this.canvas.style.position = fixed ? "fixed" : "absolute"
      if (fixed) this.canvas.style.top = `${-MARGIN}px`
      this.#anchor = -1
    }
    if (fixed || Math.abs(scrollY - this.#anchor) < 0.5) return
    this.#anchor = scrollY
    const room = Math.max(document.documentElement.scrollHeight - this.#height, 0)
    this.#top = Math.min(Math.max(scrollY - MARGIN, 0), room)
    this.canvas.style.top = `${this.#top}px`
  }

  #toScene(y: number, space: Space) {
    const canvasTop = this.#fixed ? scrollY - MARGIN : this.#top
    return canvasTop - (space === "screen" ? y + scrollY : y)
  }

  #float(bit: Bit, dt: number) {
    bit.age += dt
    const { mesh, age, life, tumble } = bit
    if (age > life) {
      this.#bits.delete(bit)
      this.#scene.remove(mesh)
      this.#spare.push(mesh)
      return
    }
    mesh.visible = age > 0
    if (age <= 0) return
    bit.vy += 60 * dt
    bit.vx *= 1 - dt
    bit.x += bit.vx * dt
    bit.y += bit.vy * dt
    const grown = Math.min(age * 7, 1) * Math.min((life - age) * 3, 1)
    mesh.scale.setScalar(Math.max(bit.size * grown, 0.01))
    mesh.position.set(bit.x, this.#toScene(bit.y, bit.space), 900)
    mesh.rotation.set(0, Math.sin(age * 5 + tumble) * 0.7, Math.sin(age * 3 + tumble) * 0.25)
  }

  /** Si el teléfono sufre, menos píxeles antes que menos cuadros. */
  #watchSpeed(elapsed: number) {
    // una pausa larga es una pestaña oculta o una escena vacía, no lentitud
    if (elapsed > 500) return
    this.#average = this.#average * 0.95 + elapsed * 0.05
    this.#slowFrames = this.#average > SLOW_FRAME ? this.#slowFrames + 1 : 0
    if (this.#slowFrames < PATIENCE || this.#pixelRatio <= 1) return
    this.#pixelRatio = Math.max(1, this.#pixelRatio - 0.5)
    this.#dirty = true
    this.#slowFrames = 0
  }
}
const HEARTS = ["#ff5c86", "#ff9dba"]
