/** Retratos: dibuja un avatar quieto y lo copia a un <canvas> normal. */

import { OrthographicCamera, Scene, WebGLRenderer } from "three"
import type { Portraits, Shot } from "../troupe"
import { Avatar } from "./avatar"
import { MOVES } from "./moves"
import { REST } from "./pose"
import type { Sculptor } from "./sculptor"
import type { Part } from "./shapes"

interface Job {
  canvas: HTMLCanvasElement
  shot: Shot
  key: string
}

/** ojos que solo aparecen en algunas caras */
const FACE_PARTS: Part[] = [["heart"], ["star"]]
/** retratos que se guardan: en el taller cada cambio pide una reja entera de miniaturas */
const ALBUM_SIZE = 140
/** tiempo de dibujo seguido antes de soltar la pantalla */
const TURN_MS = 9

export class Booth implements Portraits {
  readonly #renderer = new WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true })
  readonly #camera = new OrthographicCamera(-1, 1, 1, -1, -20, 20)
  readonly #scene = new Scene()
  readonly #shots = new Map<string, HTMLCanvasElement>()
  readonly #queue = new Set<Job>()
  #model: Avatar | null = null
  #working = false
  #closed = false
  #lost = false

  constructor(private readonly sculptor: Sculptor) {
    this.#renderer.setClearColor(0, 0)
    const { domElement } = this.#renderer
    domElement.addEventListener("webglcontextlost", (event) => (event.preventDefault(), (this.#lost = true)))
    domElement.addEventListener("webglcontextrestored", () => {
      this.#lost = false
      this.#work()
    })
  }

  shoot(canvas: HTMLCanvasElement, shot: Shot): () => void {
    const key = JSON.stringify([shot, canvas.width, canvas.height])
    const known = this.#shots.get(key)
    if (known) {
      paint(canvas, known)
      return () => {}
    }
    const job: Job = { canvas, shot, key }
    let wanted = true
    this.sculptor
      .load([...Avatar.partsFor(shot.look), ...FACE_PARTS])
      .then(() => {
        if (!wanted || this.#closed) return
        this.#queue.add(job)
        this.#work()
      })
      .catch((error) => console.warn("No se pudo hacer el retrato:", error))
    return () => {
      wanted = false
      this.#queue.delete(job)
    }
  }

  dispose() {
    this.#closed = true
    this.#queue.clear()
    this.#shots.clear()
    this.#model?.dispose()
    this.#renderer.dispose()
    this.#renderer.forceContextLoss()
  }

  #work() {
    if (this.#working) return
    this.#working = true
    const turn = () => {
      const until = performance.now() + TURN_MS
      while (performance.now() < until) {
        const [job] = this.#queue
        if (!job || this.#lost || this.#closed) {
          this.#working = false
          return
        }
        this.#queue.delete(job)
        paint(job.canvas, this.#shots.get(job.key) ?? this.#keep(job.key, this.#draw(job)))
      }
      setTimeout(turn, 8)
    }
    setTimeout(turn, 0)
  }

  #keep(key: string, picture: HTMLCanvasElement) {
    this.#shots.set(key, picture)
    if (this.#shots.size > ALBUM_SIZE) this.#shots.delete(this.#shots.keys().next().value)
    return picture
  }

  #draw({ canvas: { width, height }, shot }: Job): HTMLCanvasElement {
    const { look, feeling, frame: [center, tall] = [1.42, 1.62], yaw = -0.22 } = shot
    if (!this.#model) {
      this.#model = new Avatar(look, this.sculptor)
      this.#scene.add(this.#model.root)
    } else if (JSON.stringify(this.#model.look) !== JSON.stringify(look)) this.#model.wear(look)
    Object.assign(this.#model.pose, REST)
    this.#model.show(feeling ? MOVES[feeling].face : "sereno")
    this.#model.apply()
    this.#model.root.rotation.set(0.1, yaw, 0)

    const half = tall / 2
    const wide = (half * width) / height
    Object.assign(this.#camera, { left: -wide, right: wide, top: center + half, bottom: center - half })
    this.#camera.updateProjectionMatrix()
    this.#renderer.setPixelRatio(1)
    this.#renderer.setSize(width, height, false)
    this.#renderer.render(this.#scene, this.#camera)

    const picture = Object.assign(document.createElement("canvas"), { width, height })
    picture.getContext("2d")!.drawImage(this.#renderer.domElement, 0, 0)
    return picture
  }
}

function paint(canvas: HTMLCanvasElement, picture: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d")!
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(picture, 0, 0)
  canvas.dataset.ready = "true"
}
