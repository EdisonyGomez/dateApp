/**
 * El mismo álbum sin 3D, para equipos modestos o con el movimiento reducido. Usa las
 * mismas páginas, el mismo encuadre y la misma coreografía al pegar.
 */

import { drawPage, fingerprint, flatCoverCanvas } from "../art/pageArt"
import { contextOf, createCanvas } from "../art/shapes"
import { COVER, frameBook, PAGE, showsSpread, visibleArea, type Viewport } from "../framing"
import { isLeftPage, visiblePages, type BookPosition } from "../navigation"
import { PAGE_HEIGHT, PAGE_WIDTH, placeOf } from "../pages"
import type { PastingPose } from "../pasting"
import type { BookEvents, BookFactory, BookSource, MountedBook } from "./book"
import { listenGestures } from "./gestures"
import { pastingLayers, UNIT, type Layer } from "./pastingLayers"

const TURN_MS = 320
/** cuadros con los que se describe la animación al navegador */
const PASTING_KEYFRAMES = 90

const style = (element: HTMLElement, css: Partial<CSSStyleDeclaration>) => Object.assign(element.style, css)

class FlatBook implements MountedBook {
  private root = document.createElement("div")
  private cover = document.createElement("div")
  /** el borde de tapa que asoma detrás de las páginas */
  private board = document.createElement("div")
  private pages = [0, 1].map(() => createCanvas(PAGE_WIDTH, PAGE_HEIGHT))
  private painted = ["", ""]
  private viewport: Viewport = { width: 1, height: 1 }
  /** píxeles de pantalla por unidad de escena */
  private scale = 1
  private skip: (() => void) | null = null
  private landed: HTMLElement[] = []
  private stopListening: () => void
  private coverLook = ""

  constructor(
    host: HTMLElement,
    private source: BookSource,
    events: BookEvents,
    private animated: boolean,
  ) {
    style(this.root, { position: "absolute", inset: "0", overflow: "hidden" })
    for (const element of [this.cover, this.board, ...this.pages]) {
      style(element, { position: "absolute" })
      this.root.append(element)
    }
    for (const element of [this.cover, this.board]) style(element, { boxShadow: "0 10px 26px rgba(94,51,80,.3)" })
    host.append(this.root)

    this.stopListening = listenGestures(this.root, {
      onSwipe: events.onSwipe,
      onTap: (clientX, clientY) => {
        const box = this.root.getBoundingClientRect()
        const side = clientX - box.left < box.width / 2 ? "left" : "right"
        const index = this.visible().findIndex((_, i) => contains(this.pages[i], clientX, clientY))
        if (index < 0) return events.onTap(null, side)
        const page = this.pages[index].getBoundingClientRect()
        const hit = { page: this.visible()[index], u: (clientX - page.left) / page.width, v: (clientY - page.top) / page.height }
        events.onTap(hit, side)
      },
    })
    this.refresh()
  }

  private visible() {
    const { position, pages } = this.source.state()
    return visiblePages(position, { pages: pages.length, spread: showsSpread(this.viewport) })
  }

  /* ───────── BookView ───────── */

  async show(position: BookPosition) {
    this.refresh()
    if (!this.animated) return
    const shown = position.open ? this.pages : [this.cover]
    const enter = [{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }]
    await Promise.all(shown.map((element) => settled(element.animate(enter, { duration: TURN_MS, easing: "ease-out" }))))
  }

  async paste(photoId: string, page: number, speed: number) {
    const place = placeOf(this.source.state().pages[page], photoId)
    if (!place || !this.animated) return
    const skipped = new Promise<"skipped">((resolve) => (this.skip = () => resolve("skipped")))
    if ((await Promise.race([this.source.imageReady(place.photo), skipped])) === "skipped") return

    const image = this.source.context().imageOf(place.photo)
    const { print, shadow, tape, sticker, at, rot, animation } = pastingLayers({ ...place, page, image, sharpness: 1 })
    const center = { x: this.pageX(page) + at.x * this.scale, y: this.viewport.height / 2 - at.y * this.scale }

    const times = Array.from({ length: PASTING_KEYFRAMES }, (_, i) => (i / (PASTING_KEYFRAMES - 1)) * animation.duration)
    const poses = times.map(animation.poseAt)
    const animations = [
      this.fly(shadow, center, rot, poses.map((pose) => ({ x: 0, y: 0, z: 0, opacity: Math.max(0, 1 - pose.photo.z / 0.1) }))),
      this.fly(print, center, rot, poses.map((pose) => pose.photo)),
      tape && this.fly(tape, center, rot, poses.map((pose) => pose.tape)),
      sticker && this.fly(sticker, center, rot, poses.map((pose) => pose.sticker)),
    ].flatMap((flight) => (flight ? [flight] : []))

    const running = animations.map(({ element, frames }) => {
      this.landed.push(element)
      return element.animate(frames, { duration: animation.duration / speed, fill: "both" })
    })
    this.skip = () => running.forEach((flight) => flight.finish())
    await Promise.all(running.map(settled))
    this.skip = null
  }

  /** Un papelito y sus fotogramas; más cerca de quien mira se ve más grande. */
  private fly(layer: Layer, center: { x: number; y: number }, rot: number, poses: (Partial<PastingPose["photo"]> & { opacity?: number } | null)[]) {
    const element = layer.canvas
    const [width, height] = [layer.width * UNIT * this.scale, layer.height * UNIT * this.scale]
    style(element, { position: "absolute", left: `${center.x - width / 2}px`, top: `${center.y - height / 2}px`, width: `${width}px`, height: `${height}px` })
    this.root.append(element)
    const frames = poses.map((pose) => {
      if (!pose) return { opacity: 0, transform: "none" }
      const { x = 0, y = 0, z = 0, turn = 0, opacity = 1 } = pose
      return {
        opacity,
        transform: `translate(${x * this.scale}px, ${-y * this.scale}px) scale(${1 + z * 0.22}) rotate(${rot - turn}rad)`,
      }
    })
    return { element, frames }
  }

  finishPasting() {
    this.skip?.()
  }

  refresh() {
    const { pages, position } = this.source.state()
    const context = this.source.context()
    const visible = this.visible()
    const { distance } = frameBook(this.viewport, { opened: position.open ? 1 : 0, page: position.page })
    this.scale = this.viewport.height / visibleArea(this.viewport, distance).height

    style(this.cover, { display: position.open ? "none" : "block" })
    style(this.board, { display: position.open ? "block" : "none" })
    if (position.open) this.placeBoard(visible)
    else this.paintCover()
    this.pages.forEach((canvas, i) => {
      const index = visible[i]
      const page = pages[index]
      style(canvas, { display: page ? "block" : "none" })
      if (!page) return
      const [width, height] = [PAGE.width * this.scale, PAGE.height * this.scale]
      style(canvas, {
        width: `${width}px`,
        height: `${height}px`,
        left: `${this.pageX(index) - width / 2}px`,
        top: `${(this.viewport.height - height) / 2}px`,
        borderRadius: isLeftPage(index) ? "10px 3px 3px 10px" : "3px 10px 10px 3px",
      })
      const look = `${index}|${fingerprint(page, context)}`
      if (look === this.painted[i]) return
      this.painted[i] = look
      drawPage(contextOf(canvas), page, index, context)
    })
    this.landed.splice(0).forEach((element) => element.remove())
  }

  private placeBoard(visible: number[]) {
    const { scale } = this
    const edge = 0.06 * scale
    // el álbum siempre se ve entero, aunque la primera página no tenga compañera
    const [first, last] = showsSpread(this.viewport) ? [1, 2] : [visible[0], visible[0]]
    const left = this.pageX(first) - (PAGE.width * scale) / 2 - edge
    const right = this.pageX(last) + (PAGE.width * scale) / 2 + edge
    const height = PAGE.height * scale + 2 * edge
    style(this.board, {
      left: `${left}px`,
      width: `${right - left}px`,
      top: `${(this.viewport.height - height) / 2}px`,
      height: `${height}px`,
      borderRadius: `${0.1 * scale}px`,
      background: this.source.cover().style.base,
    })
  }

  private paintCover() {
    const [width, height] = [COVER.width * this.scale, COVER.height * this.scale]
    style(this.cover, {
      width: `${width}px`,
      height: `${height}px`,
      left: `${(this.viewport.width - width) / 2}px`,
      top: `${(this.viewport.height - height) / 2}px`,
      borderRadius: `${width * 0.03}px ${width * 0.09}px ${width * 0.09}px ${width * 0.03}px`,
      overflow: "hidden",
      rotate: "-3deg",
    })
    const design = this.source.cover()
    const look = JSON.stringify([design.style.base, design.title, !!design.image])
    if (look === this.coverLook) return
    this.coverLook = look
    const canvas = flatCoverCanvas(design)
    style(canvas, { width: "100%", height: "100%", display: "block" })
    this.cover.replaceChildren(canvas)
  }

  /** Centro horizontal de una página, en píxeles de pantalla. */
  private pageX(page: number) {
    const offset = showsSpread(this.viewport) ? ((isLeftPage(page) ? -1 : 1) * PAGE.width) / 2 : 0
    return this.viewport.width / 2 + offset * this.scale
  }

  resize(viewport: Viewport) {
    this.viewport = viewport
    this.finishPasting()
    this.refresh()
  }

  dispose() {
    this.stopListening()
    this.finishPasting()
    this.root.remove()
  }
}

const contains = (element: HTMLElement, x: number, y: number) => {
  const box = element.getBoundingClientRect()
  return x >= box.left && x <= box.right && y >= box.top && y <= box.bottom
}

/** Una animación cancelada también cuenta como terminada. */
const settled = (animation: Animation) => animation.finished.then(() => undefined, () => undefined)

export const createFlatBook =
  (animated: boolean): BookFactory =>
  (host, source, events) =>
    new FlatBook(host, source, events, animated)
