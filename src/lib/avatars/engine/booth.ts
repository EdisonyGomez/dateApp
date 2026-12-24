/** Retratos: dibuja un avatar o una figura, quietos, y los copia a un <canvas> normal. */

import { Group, OrthographicCamera, Scene, WebGLRenderer, type Mesh, type Object3D } from "three"
import type { Portraits, Shot } from "../troupe"
import { Avatar } from "./avatar"
import { FIGURES, type FigureName } from "./figures"
import { MOVES } from "./moves"
import { REST } from "./pose"
import type { Sculptor } from "./sculptor"
import type { Part } from "./shapes"
import { solid, Toon } from "./toon"

/** lo que se pone frente a la cámara y qué tanto de eso se ve */
interface Pose {
  subject: Object3D
  center: number
  tall: number
}
interface Job {
  canvas: HTMLCanvasElement
  key: string
  pose(): Pose
}

/** ojos que solo aparecen en algunas caras */
const FACE_PARTS: Part[] = [["heart"], ["star"]]
/** retratos que se guardan: en el taller cada cambio pide una reja entera de miniaturas */
const ALBUM_SIZE = 140
/** tiempo de dibujo seguido antes de soltar la pantalla */
const TURN_MS = 9
/** las figuras se ven un poco desde arriba, como el tablero donde van */
const FIGURE_VIEW = { x: 0.34, y: -0.36, center: 0.7, tall: 2.05 }

export class Booth implements Portraits {
  readonly #renderer = new WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true })
  readonly #camera = new OrthographicCamera(-1, 1, 1, -1, -20, 20)
  readonly #scene = new Scene()
  readonly #figures = new Map<FigureName, Group>()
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
    return this.#ask(canvas, [shot], [...Avatar.partsFor(shot.look), ...FACE_PARTS], () => this.#sit(shot))
  }

  figure(canvas: HTMLCanvasElement, name: FigureName): () => void {
    return this.#ask(canvas, [name], partsOf(name), () => ({ ...FIGURE_VIEW, subject: this.#figure(name) }))
  }

  #ask(canvas: HTMLCanvasElement, what: unknown[], parts: Part[], pose: Job["pose"]): () => void {
    const key = JSON.stringify([...what, canvas.width, canvas.height])
    const known = this.#shots.get(key)
    if (known) {
      paint(canvas, known)
      return () => {}
    }
    const job: Job = { canvas, key, pose }
    let wanted = true
    this.sculptor
      .load(parts)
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
    for (const { children } of this.#figures.values()) for (const child of children) ((child as Mesh).material as Toon).dispose()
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

  /** El avatar, con la ropa y la cara que pide la foto. */
  #sit({ look, feeling, frame: [center, tall] = [1.42, 1.62], yaw = -0.22 }: Shot): Pose {
    if (!this.#model) this.#model = new Avatar(look, this.sculptor)
    else if (JSON.stringify(this.#model.look) !== JSON.stringify(look)) this.#model.wear(look)
    Object.assign(this.#model.pose, REST)
    this.#model.show(feeling ? MOVES[feeling].face : "sereno")
    this.#model.apply()
    this.#model.root.rotation.set(0.1, yaw, 0)
    return { subject: this.#model.root, center, tall }
  }

  #figure(name: FigureName): Group {
    let figure = this.#figures.get(name)
    if (!figure) {
      figure = new Group()
      FIGURES[name].forEach(({ color, line }, i) => figure!.add(solid(this.sculptor.mold(["figure", name, i]), new Toon({ color }), line)))
      figure.rotation.set(FIGURE_VIEW.x, FIGURE_VIEW.y, 0)
      this.#figures.set(name, figure)
    }
    return figure
  }

  #draw({ canvas: { width, height }, pose }: Job): HTMLCanvasElement {
    const { subject, center, tall } = pose()
    this.#scene.clear()
    this.#scene.add(subject)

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

const partsOf = (name: FigureName): Part[] => FIGURES[name].map((_, i) => ["figure", name, i])

function paint(canvas: HTMLCanvasElement, picture: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d")!
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(picture, 0, 0)
  canvas.dataset.ready = "true"
}
