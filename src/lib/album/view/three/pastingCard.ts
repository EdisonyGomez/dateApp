/** La foto en el aire: papel, cinta y sticker sueltos, y la patita que los coloca. */

import * as THREE from "three"
import type { Mascot } from "../../art/mascots"
import { PAGE } from "../../framing"
import { UNIT, type Layer, type PastingLayers } from "../pastingLayers"
import { Paw } from "./paw"
import { addMesh, canvasTexture, disposeTree } from "./stage"

/** el papel se dobla apenas mientras lo sostienen de abajo */
const FLEX = 0.05
/** separación entre papelitos ya pegados, para que no se peleen por quién va encima */
const ABOVE = { shadow: 0.0015, print: 0.003, tape: 0.0045, sticker: 0.006 }

export class PastingCard {
  readonly group = new THREE.Group()
  private shadow: Sheet
  private print: Sheet
  private tape: Sheet | null
  private sticker: Sheet | null
  private paw: Paw

  /** `surface` da la altura de la página en cada distancia al lomo. */
  constructor(
    private layers: PastingLayers,
    private surface: (x: number) => number,
    mascot: Mascot,
  ) {
    const { shadow, print, tape, sticker, side, rot } = layers
    this.shadow = new Sheet(shadow, rot, 1)
    this.print = new Sheet(print, rot, 2)
    this.tape = tape && new Sheet(tape, rot, 3)
    this.sticker = sticker && new Sheet(sticker, rot, 4)
    this.shadow.mesh.castShadow = false
    this.paw = new Paw(mascot, side)

    this.group.position.x = (side * PAGE.width) / 2
    for (const sheet of [this.shadow, this.print, this.tape, this.sticker]) if (sheet) this.group.add(sheet.mesh)
    this.group.add(this.paw.group)
    this.show(0)
  }

  show(ms: number) {
    const { at, animation } = this.layers
    const pose = animation.poseAt(ms)
    const heightAt = (x: number) => this.surface(x + this.group.position.x)
    const place = (sheet: Sheet, to: Placement, above: number) =>
      sheet.place({ ...to, x: at.x + to.x, y: at.y + to.y, z: to.z + above }, heightAt)

    place(this.print, { ...pose.photo, flex: FLEX * Math.min(1, pose.photo.z / 0.3) }, ABOVE.print)
    place(this.shadow, { x: 0, y: 0, z: 0 }, ABOVE.shadow)
    this.shadow.opacity = Math.max(0, 1 - pose.photo.z / 0.1)
    for (const piece of ["tape", "sticker"] as const) {
      const [sheet, to] = [this[piece], pose[piece]]
      if (!sheet) continue
      sheet.mesh.visible = to !== null
      if (to) place(sheet, to, ABOVE[piece])
    }
    const [x, y] = [at.x + pose.paw.x, at.y + pose.paw.y]
    this.paw.moveTo(x, y, pose.paw.z + heightAt(x) + 0.01)
  }

  dispose() {
    this.group.removeFromParent()
    disposeTree(this.group)
  }
}

/* ───────── un papel que sigue la curva de la página ───────── */

const COLUMNS = 14
const ROWS = 10

interface Placement {
  x: number
  y: number
  z: number
  turn?: number
  tilt?: number
  flex?: number
}

class Sheet {
  readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial>
  private flat: Float32Array
  private height: number

  constructor(
    { canvas, width, height }: Layer,
    private rot: number,
    order: number,
  ) {
    const geometry = new THREE.PlaneGeometry(width * UNIT, height * UNIT, COLUMNS, ROWS)
    const surface = new THREE.MeshStandardMaterial({
      map: canvasTexture(canvas),
      roughness: 0.9,
      transparent: true,
      alphaTest: 0.02, // además, la sombra sale con la forma del marco
      side: THREE.DoubleSide,
      depthWrite: order > 1,
    })
    this.mesh = addMesh(new THREE.Group(), geometry, surface) as Sheet["mesh"]
    this.mesh.renderOrder = order
    this.mesh.frustumCulled = false
    this.flat = (geometry.attributes.position.array as Float32Array).slice()
    this.height = height * UNIT
  }

  set opacity(value: number) {
    this.mesh.material.opacity = value
    this.mesh.visible = value > 0.01
  }

  place({ x, y, z, turn = 0, tilt = 0, flex = 0 }: Placement, heightAt: (x: number) => number) {
    const { position } = this.mesh.geometry.attributes
    const array = position.array as Float32Array
    const angle = turn - this.rot
    const [cos, sin, tiltCos, tiltSin] = [Math.cos(angle), Math.sin(angle), Math.cos(tilt), Math.sin(tilt)]
    for (let i = 0; i < array.length; i += 3) {
      const [lx, ly] = [this.flat[i], this.flat[i + 1]]
      const up = ly * tiltCos
      const px = x + lx * cos - up * sin
      array[i] = px
      array[i + 1] = y + lx * sin + up * cos
      array[i + 2] = z + ly * tiltSin - flex * (ly / this.height + 0.5) ** 2 + heightAt(px)
    }
    position.needsUpdate = true
    this.mesh.geometry.computeVertexNormals()
  }
}
