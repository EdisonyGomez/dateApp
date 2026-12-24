/** Las hojas: se curvan al pasar y cada cara lleva pintada su página. */

import * as THREE from "three"
import { drawPage, fingerprint } from "../../art/pageArt"
import { contextOf, createCanvas } from "../../art/shapes"
import { PAGE } from "../../framing"
import { isLeftPage } from "../../navigation"
import { PAGE_HEIGHT, PAGE_WIDTH } from "../../pages"
import type { BookSource, PageHit } from "../book"
import { BOARD_DEPTH } from "./cover3d"
import { addMesh, canvasTexture, disposeTree, material } from "./stage"

const COLUMNS = 26
const ROWS = 5
const PAPER = "#FFFAF4"

/** Lomita que hace el papel al salir del lomo; `u` va de 0 (lomo) a 1 (borde). */
const bulge = (u: number) => 0.05 * Math.sin(Math.PI * Math.sqrt(Math.min(1, u)))

interface Leaf {
  group: THREE.Group
  positions: THREE.BufferAttribute
  faces: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>[]
  /** con qué valor de `turned` se curvó por última vez */
  shapedAt: number
}

interface PaintedPage {
  canvas: HTMLCanvasElement
  texture: THREE.CanvasTexture
  look: string
}

export class Leaves {
  readonly group = new THREE.Group()
  private leaves = new Map<number, Leaf>()
  private painted = new Map<number, PaintedPage>()
  private stacks: THREE.Mesh[]
  private count = 0
  /** píxeles de textura por píxel de página */
  private sharpness = 1

  constructor(private source: BookSource) {
    const paper = material(PAPER)
    const block = new THREE.BoxGeometry(PAGE.width - 0.02, PAGE.height - 0.02, 1)
    this.stacks = [-1, 1].map((side) => {
      const stack = addMesh(this.group, block, paper)
      stack.position.x = (side * PAGE.width) / 2
      return stack
    })
    this.refresh()
  }

  /* ───────── medidas ───────── */

  /** separación entre hojas: un álbum gordo no puede crecer sin fin */
  private get gap() {
    return Math.min(0.012, 0.18 / this.count)
  }
  get thickness() {
    return this.count * this.gap
  }

  /** Altura de la superficie de una página ya apoyada, según la distancia al lomo. */
  surfaceOf(page: number): (x: number) => number {
    const leaf = Math.floor(page / 2)
    const below = isLeftPage(page) ? leaf : this.count - 1 - leaf
    const base = BOARD_DEPTH + below * this.gap + 0.004
    return (x) => base + bulge(Math.abs(x) / PAGE.width)
  }

  /* ───────── pintura ───────── */

  setSharpness(sharpness: number) {
    if (sharpness === this.sharpness) return
    this.sharpness = sharpness
    for (const { texture } of this.painted.values()) texture.dispose()
    this.painted.clear()
    this.refresh()
  }

  /** Vuelve a pintar lo que cambió y nada más. */
  refresh() {
    const count = this.source.state().pages.length / 2
    if (count !== this.count) {
      this.count = count
      for (const [index, leaf] of this.leaves) {
        leaf.shapedAt = NaN
        if (index >= count) this.removeLeaf(index)
      }
    }
    for (const leaf of this.leaves.values()) leaf.faces.forEach((face) => this.dress(face))
  }

  private dress(face: Leaf["faces"][number]) {
    const index: number = face.userData.page
    const map = this.textureOf(index)
    if (face.material.map === map) return
    face.material.map = map
    face.material.needsUpdate = true
  }

  private textureOf(index: number): THREE.CanvasTexture | null {
    const page = this.source.state().pages[index]
    if (!page) return null
    const context = this.source.context()
    const look = fingerprint(page, context)
    let painted = this.painted.get(index)
    if (painted?.look === look) return painted.texture

    if (!painted) {
      const canvas = createCanvas(PAGE_WIDTH * this.sharpness, PAGE_HEIGHT * this.sharpness)
      painted = { canvas, texture: canvasTexture(canvas), look }
      this.painted.set(index, painted)
    }
    const g = contextOf(painted.canvas)
    g.setTransform(this.sharpness, 0, 0, this.sharpness, 0, 0)
    drawPage(g, page, index, context)
    painted.look = look
    painted.texture.needsUpdate = true
    return painted.texture
  }

  /* ───────── movimiento ───────── */

  /** `turned` = hojas pasadas a la izquierda; los decimales son la hoja en el aire. */
  pose(turned: number, opened: number) {
    const last = this.count - 1
    const first = Math.max(0, Math.floor(turned + 1e-6) - 2)
    const end = Math.min(last, Math.ceil(turned - 1e-6) + 1)
    for (const index of [...this.leaves.keys()]) if (index < first || index > end) this.removeLeaf(index)
    for (let index = first; index <= end; index++) {
      const leaf = this.leaves.get(index) ?? this.addLeaf(index)
      if (leaf.shapedAt !== turned) this.shape(leaf, index, turned)
      leaf.group.visible = opened > 0.001 || index >= end - 1
    }
    for (const [page, { texture }] of this.painted) {
      if (page >= 2 * first - 2 && page <= 2 * end + 3) continue
      texture.dispose()
      this.painted.delete(page)
    }
    // las hojas que no se ven una por una son un bloque de papel
    const [left, right] = this.stacks
    for (const [stack, sheets] of [[left, first], [right, last - end]] as const) {
      const depth = Math.max(0.001, sheets * this.gap)
      stack.visible = sheets > 0
      stack.scale.z = depth
      stack.position.z = BOARD_DEPTH + depth / 2
    }
  }

  private addLeaf(index: number): Leaf {
    const positions = new THREE.BufferAttribute(new Float32Array((COLUMNS + 1) * (ROWS + 1) * 3), 3)
    const uv: [number[], number[]] = [[], []]
    const triangles: [number[], number[]] = [[], []]
    for (let row = 0; row <= ROWS; row++) {
      for (let column = 0; column <= COLUMNS; column++) {
        uv[0].push(column / COLUMNS, row / ROWS)
        uv[1].push(1 - column / COLUMNS, row / ROWS)
        if (row === ROWS || column === COLUMNS) continue
        const a = row * (COLUMNS + 1) + column
        const [b, c, d] = [a + 1, a + COLUMNS + 1, a + COLUMNS + 2]
        triangles[0].push(a, b, c, b, d, c)
        triangles[1].push(a, c, b, b, c, d)
      }
    }
    const group = new THREE.Group()
    // anverso y reverso comparten posiciones; cada cara mira para su lado
    const faces = [0, 1].map((side) => {
      const geometry = new THREE.BufferGeometry()
      geometry.setAttribute("position", positions)
      geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv[side], 2))
      geometry.setIndex(triangles[side])
      const face = addMesh(group, geometry, material("#ffffff", { roughness: 0.9 })) as Leaf["faces"][number]
      face.userData.page = 2 * index + side
      face.frustumCulled = false
      this.dress(face)
      return face
    })
    const leaf = { group, positions, faces, shapedAt: NaN }
    this.leaves.set(index, leaf)
    this.group.add(group)
    return leaf
  }

  private removeLeaf(index: number) {
    const leaf = this.leaves.get(index)
    if (!leaf) return
    // las texturas se reutilizan: las suelta `pose` cuando la página queda lejos
    leaf.faces.forEach((face) => (face.material.map = null))
    disposeTree(leaf.group)
    leaf.group.removeFromParent()
    this.leaves.delete(index)
  }

  private shape(leaf: Leaf, index: number, turned: number) {
    const t = Math.min(1, Math.max(0, turned - index))
    const base = BOARD_DEPTH + ((this.count - 1 - index) * (1 - t) + index * t) * this.gap + 0.004
    const resting = Math.abs(Math.cos(Math.PI * t))
    const step = PAGE.width / COLUMNS
    const array = leaf.positions.array as Float32Array
    let k = 0
    for (let row = 0; row <= ROWS; row++) {
      const v = row / ROWS
      let [x, z] = [0, 0]
      for (let column = 0; column <= COLUMNS; column++, k += 3) {
        const u = column / COLUMNS
        // el borde va más atrasado que el lomo, y la esquina de abajo se adelanta un poco
        const local = Math.min(1, Math.max(0, t * 1.42 - 0.3 * u - 0.12 * v * u))
        const angle = Math.PI * local * local * (3 - 2 * local)
        if (column) {
          x += Math.cos(angle) * step
          z += Math.sin(angle) * step
        }
        array[k] = x
        array[k + 1] = (v - 0.5) * PAGE.height
        array[k + 2] = base + z + resting * bulge(u)
      }
    }
    leaf.positions.needsUpdate = true
    for (const { geometry } of leaf.faces) {
      geometry.computeVertexNormals()
      geometry.computeBoundingSphere()
    }
    leaf.shapedAt = turned
  }

  hit(ray: THREE.Raycaster): PageHit | null {
    const faces = [...this.leaves.values()].flatMap((leaf) => leaf.faces)
    const [first] = ray.intersectObjects(faces, false)
    if (!first?.uv) return null
    return { page: first.object.userData.page, u: first.uv.x, v: 1 - first.uv.y }
  }

  dispose() {
    for (const { texture } of this.painted.values()) texture.dispose()
  }
}
