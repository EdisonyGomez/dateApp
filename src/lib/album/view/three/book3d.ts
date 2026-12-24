/** El álbum en 3D: junta tapa, hojas y la foto que se está pegando. */

import * as THREE from "three"
import { frameBook, type Viewport } from "../../framing"
import { leavesTurned, type BookPosition } from "../../navigation"
import { placeOf } from "../../pages"
import type { BookEvents, BookFactory, BookSource, MountedBook } from "../book"
import { listenGestures } from "../gestures"
import { pastingLayers } from "../pastingLayers"
import { BOARD_DEPTH, Cover3D } from "./cover3d"
import { Leaves } from "./leaves"
import { PastingCard } from "./pastingCard"
import { addMesh, easeInOut, easeOut, linear, Stage, type Motion } from "./stage"

const OPEN_MS = 1250
const TURN_MS = 950
/** nadie quiere ver pasar veinte hojas una por una */
const MAX_LEAVES_SEEN = 2.5

class Book3D implements MountedBook {
  private stage: Stage
  private book = new THREE.Group()
  private cover = new Cover3D()
  private leaves: Leaves

  private opened = 0
  private turned = 0
  private motion: Motion | null = null
  private target: { key: string; done: Promise<void> } | null = null

  private skipPasting: (() => void) | null = null
  /** fotos ya pegadas que esperan a que su página se repinte con ellas */
  private landed: PastingCard[] = []

  private camera: { x: number; distance: number } | null = null
  private pointer = { x: 0, y: 0 }
  private lean = { x: 0, y: 0 }
  private listeners = new AbortController()

  constructor(
    host: HTMLElement,
    private source: BookSource,
    private events: BookEvents,
  ) {
    this.leaves = new Leaves(source)
    this.stage = new Stage(host, this.frame)
    this.stage.scene.add(this.book)
    this.book.add(this.cover.group, this.leaves.group)
    const table = addMesh(this.book, new THREE.PlaneGeometry(14, 14), new THREE.ShadowMaterial({ color: "#5E3350", opacity: 0.22 }), { castShadow: false })
    table.position.z = -0.01
    this.cover.dress(source.cover())
    this.listen(this.stage.renderer.domElement)
  }

  /* ───────── BookView ───────── */

  show(position: BookPosition): Promise<void> {
    const key = `${position.open}:${position.page}`
    if (this.target?.key === key) return this.target.done
    this.target = { key, done: Promise.resolve() }
    this.target.done = this.travel(key, position)
    return this.target.done
  }

  private async travel(key: string, { open, page }: BookPosition) {
    const superseded = () => this.target?.key !== key
    const goal = open ? leavesTurned(page) : 0
    if (open && this.opened < 1) await this.move("opened", 1, OPEN_MS * (1 - this.opened))
    if (superseded()) return
    if (this.turned !== goal) {
      const distance = goal - this.turned
      // en viajes largos se empieza cerca del destino
      if (Math.abs(distance) > MAX_LEAVES_SEEN + 0.5) this.turned = goal - Math.sign(distance) * MAX_LEAVES_SEEN
      await this.move("turned", goal, open ? TURN_MS + 180 * Math.abs(goal - this.turned) : 700)
    }
    if (superseded()) return
    if (!open && this.opened > 0) await this.move("opened", 0, TURN_MS)
    this.stage.wake() // en una sola página puede cambiar solo la cámara
  }

  private move(what: "opened" | "turned", to: number, ms: number): Promise<void> {
    // si algo ya venía moviéndose sigue desde ahí, sin volver a arrancar de cero
    const ease = this.motion ? easeOut : easeInOut
    this.motion?.cancel()
    const from = this[what]
    const motion = this.stage.animate(Math.max(1, ms), (progress) => (this[what] = from + (to - from) * progress), ease)
    this.motion = motion
    return motion.done.then(() => {
      if (this.motion === motion) this.motion = null
    })
  }

  async paste(photoId: string, page: number, speed: number) {
    const place = placeOf(this.source.state().pages[page], photoId)
    if (!place) return
    const skipped = new Promise<"skipped">((resolve) => (this.skipPasting = () => resolve("skipped")))
    if ((await Promise.race([this.source.imageReady(place.photo), skipped])) === "skipped") return

    const image = this.source.context().imageOf(place.photo)
    const layers = pastingLayers({ ...place, page, image, sharpness: this.sharpness })
    const card = new PastingCard(layers, this.leaves.surfaceOf(page), this.source.mascotOf(place.photo))
    this.book.add(card.group)
    const { duration } = layers.animation
    const motion = this.stage.animate(duration / speed, (progress) => card.show(progress * duration), linear)
    this.skipPasting = motion.finish
    await motion.done
    this.skipPasting = null
    this.landed.push(card)
  }

  finishPasting() {
    this.skipPasting?.()
  }

  refresh() {
    this.leaves.refresh()
    this.cover.dress(this.source.cover())
    // en el mismo cuadro la foto pasa de estar en el aire a estar pintada en la página
    for (const card of this.landed.splice(0)) card.dispose()
    this.stage.wake()
  }

  /* ───────── tamaño ───────── */

  private get sharpness() {
    const { height } = this.stage.viewport
    return height * this.stage.renderer.getPixelRatio() > 1250 ? 1.4 : 1
  }

  resize(viewport: Viewport) {
    this.camera = null // el encuadre nuevo entra directo, sin deslizarse
    this.stage.resize(viewport)
    this.leaves.setSharpness(this.sharpness)
    this.stage.wake()
  }

  dispose() {
    this.listeners.abort()
    this.finishPasting()
    this.leaves.dispose()
    this.stage.dispose()
  }

  /* ───────── cada cuadro ───────── */

  private frame = (ms: number): boolean => {
    const { opened, turned, stage } = this
    this.leaves.pose(turned, opened)
    this.cover.pose(opened, this.leaves.thickness)

    // mientras se abre la tapa se mira la primera página, no el forro vacío de la izquierda
    const page = opened < 1 ? 0 : this.source.state().position.page
    const goal = frameBook(stage.viewport, { opened, page })
    this.camera ??= { ...goal }
    const view = this.camera
    view.x += (goal.x - view.x) * follow(ms, 110)
    view.distance += (goal.distance - view.distance) * follow(ms, 75)
    this.lean.x += (this.pointer.x - this.lean.x) * follow(ms, 160)
    this.lean.y += (this.pointer.y - this.lean.y) * follow(ms, 160)

    const closed = 1 - opened
    this.book.position.x = -view.x
    this.book.rotation.set(-0.3 * closed - 0.2 * opened + this.lean.y * 0.07, 0.1 * closed + this.lean.x * 0.09, 0)
    stage.scene.rotation.z = -0.075 * closed
    stage.camera.position.set(0, 0, view.distance + 2 * BOARD_DEPTH) // desde lo alto del álbum, no desde la mesa

    return (
      Math.abs(goal.x - view.x) > 0.001 ||
      Math.abs(goal.distance - view.distance) > 0.002 ||
      Math.abs(this.pointer.x - this.lean.x) + Math.abs(this.pointer.y - this.lean.y) > 0.004
    )
  }

  /* ───────── dedos y mouse ───────── */

  private listen(canvas: HTMLCanvasElement) {
    const { signal } = this.listeners
    const relative = (clientX: number, clientY: number) => {
      const box = canvas.getBoundingClientRect()
      return { x: ((clientX - box.left) / box.width) * 2 - 1, y: ((clientY - box.top) / box.height) * 2 - 1 }
    }
    const stop = listenGestures(canvas, {
      onSwipe: this.events.onSwipe,
      onTap: (clientX, clientY) => {
        const { x, y } = relative(clientX, clientY)
        const ray = new THREE.Raycaster()
        ray.setFromCamera(new THREE.Vector2(x, -y), this.stage.camera)
        this.events.onTap(this.opened > 0.5 ? this.leaves.hit(ray) : null, x < 0 ? "left" : "right")
      },
    })
    signal.addEventListener("abort", stop)
    canvas.addEventListener("webglcontextlost", () => this.events.onFailure(), { signal })
    if (!window.matchMedia("(hover: hover)").matches) return

    // con mouse, el álbum se inclina apenas hacia el cursor
    const lookAt = (point: { x: number; y: number }) => {
      this.pointer = point
      this.stage.wake()
    }
    canvas.addEventListener("pointermove", (event) => lookAt(relative(event.clientX, event.clientY)), { signal })
    canvas.addEventListener("pointerleave", () => lookAt({ x: 0, y: 0 }), { signal })
  }
}

/** Cuánto acercarse a la meta en este cuadro: igual de suave a 60 que a 120 Hz. */
const follow = (ms: number, time: number) => 1 - Math.exp(-ms / time)

export const createBook3D: BookFactory = (host, source, events) => new Book3D(host, source, events)
