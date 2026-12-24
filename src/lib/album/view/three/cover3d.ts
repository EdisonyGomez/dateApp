/** Las dos tapas acolchadas: encaje, ventana de corazón, moño, lomo y forro. */

import * as THREE from "three"
import { toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js"
import { blend, CHERRY } from "../../art/palette"
import { coverCanvas, liningCanvas, windowCanvas, type CoverDesign } from "../../art/pageArt"
import { COVER } from "../../framing"
import { addMesh, canvasTexture, material, replaceMap } from "./stage"

export const BOARD_DEPTH = 0.13
const BEVEL = 0.055
const HEART = { x: COVER.width / 2, y: 0.4, size: 1.04 }

export class Cover3D {
  readonly group = new THREE.Group()
  private front = new THREE.Group()
  private spine: THREE.Mesh
  private drawn = ""

  private fabric = material()
  private edge = material()
  private lace = material("#FFFDFA")
  private ring = material()
  private bow = material()
  private knot = material()
  private lining = material("#ffffff", { side: THREE.DoubleSide })
  private window = material()

  constructor() {
    const back = new THREE.Group()
    this.group.add(back, this.front)

    // el bisel ancho es lo que da el aspecto acolchado
    const board = toCreasedNormals(
      new THREE.ExtrudeGeometry(boardShape(BEVEL, 0.15), {
        depth: BOARD_DEPTH - 2 * BEVEL,
        bevelThickness: BEVEL,
        bevelSize: BEVEL,
        bevelSegments: 7,
        curveSegments: 10,
      }).translate(0, 0, BEVEL),
      0.7,
    )
    const lace = new THREE.ExtrudeGeometry(laceShape(), { depth: 0.012, bevelEnabled: false, curveSegments: 7 })
    const lining = new THREE.ShapeGeometry(boardShape(BEVEL, 0.15))
    for (const [side, liningZ] of [[back, BOARD_DEPTH + 0.001], [this.front, -0.001]] as const) {
      addMesh(side, board, [this.fabric, this.edge])
      addMesh(side, lace, this.lace).position.z = 0.03
      addMesh(side, lining, this.lining, { castShadow: false }).position.z = liningZ
    }

    this.addHeartWindow()
    this.addBow()
    this.spine = addMesh(this.group, new THREE.CapsuleGeometry(1, 30, 10, 28), this.edge)
  }

  private addHeartWindow() {
    const outline = heartOutline()
    const pane = new THREE.ShapeGeometry(new THREE.Shape(outline))
    const { position, uv } = pane.attributes
    for (let i = 0; i < position.count; i++) uv.setXY(i, position.getX(i) + 0.5, position.getY(i) + 0.5)
    const window = addMesh(this.front, pane, this.window, { castShadow: false })
    window.scale.set(HEART.size, HEART.size, 1)
    window.position.set(HEART.x, HEART.y, BOARD_DEPTH + 0.003)

    const path = new THREE.CatmullRomCurve3(outline.map((p) => new THREE.Vector3(p.x * HEART.size, p.y * HEART.size, 0)), true)
    addMesh(this.front, new THREE.TubeGeometry(path, 160, 0.05, 14, true), this.ring).position.set(HEART.x, HEART.y, BOARD_DEPTH + 0.01)
  }

  private addBow() {
    const bow = new THREE.Group()
    bow.position.set(HEART.x, HEART.y - 0.47, BOARD_DEPTH + 0.07)
    bow.rotation.z = -0.05
    bow.scale.setScalar(0.92)
    this.front.add(bow)
    const [loop, tail] = [bowLoop(), bowTail()]
    for (const side of [1, -1]) {
      addMesh(bow, loop, this.bow).rotation.set(0, side > 0 ? 0 : Math.PI, 0.2)
      const hanging = addMesh(bow, tail, this.bow)
      hanging.position.set(side * 0.02, -0.03, -0.05)
      hanging.rotation.z = side * 0.48
    }
    addMesh(bow, new THREE.SphereGeometry(1, 24, 18), this.knot).scale.set(0.082, 0.1, 0.1)
  }

  /** Repinta la tapa solo si algo cambió. */
  dress(design: CoverDesign) {
    const { style, title, image } = design
    const look = JSON.stringify([style.base, title, image ? imageKey(image) : null])
    if (look === this.drawn) return
    this.drawn = look

    const fabric = canvasTexture(coverCanvas(design))
    fabric.repeat.set(1 / COVER.width, 1 / COVER.height)
    fabric.offset.set(0, 0.5)
    replaceMap(this.fabric, fabric)
    replaceMap(this.window, canvasTexture(windowCanvas(image)))
    const lining = canvasTexture(liningCanvas(style.base))
    lining.wrapS = lining.wrapT = THREE.RepeatWrapping
    lining.repeat.set(3, 3)
    replaceMap(this.lining, lining)

    this.edge.color.set(style.base)
    this.ring.color.set(style.heart)
    this.bow.color.set(style.bow)
    this.knot.color.set(blend(style.bow, CHERRY, 0.22))
  }

  /** `opened` de 0 a 1; `thickness` es el grosor de todas las hojas. */
  pose(opened: number, thickness: number) {
    this.front.rotation.y = -Math.PI * opened
    this.front.position.z = BOARD_DEPTH + (thickness + 0.03) * (1 - opened)
    const depth = ((2 * BOARD_DEPTH + thickness) / 2) * (1 - opened) + BOARD_DEPTH * 0.42 * opened
    this.spine.scale.set(0.075 - 0.02 * opened, (COVER.height - 0.1) / 32, depth)
    this.spine.position.set(-0.012, 0, depth)
  }
}

let keys = 0
const imageKeys = new WeakMap<object, number>()
const imageKey = (image: object) => {
  if (!imageKeys.has(image)) imageKeys.set(image, ++keys)
  return imageKeys.get(image)
}

/* ───────── formas ───────── */

/** Tapa redondeada; el lado del lomo casi recto. */
function boardShape(margin: number, r: number): THREE.Shape {
  const [x0, x1, y, inner] = [margin, COVER.width - margin, COVER.height / 2 - margin, r * 0.5]
  return new THREE.Shape()
    .moveTo(x0 + inner, -y)
    .lineTo(x1 - r, -y)
    .quadraticCurveTo(x1, -y, x1, -y + r)
    .lineTo(x1, y - r)
    .quadraticCurveTo(x1, y, x1 - r, y)
    .lineTo(x0 + inner, y)
    .quadraticCurveTo(x0, y, x0, y - inner)
    .lineTo(x0, -y + inner)
    .quadraticCurveTo(x0, -y, x0 + inner, -y) as THREE.Shape
}

/** Puntilla con un agujerito en cada onda. */
function laceShape(): THREE.Shape {
  const shape = new THREE.Shape()
  const [r, x1, y, nx, ny] = [0.066, COVER.width - 0.02, COVER.height / 2 - 0.02, 12, 16]
  const [rx, ry] = [x1 / nx / 2, y / ny]
  shape.moveTo(0, -y)
  for (let i = 0; i < nx; i++) shape.absellipse(rx * (2 * i + 1), -y, rx, r, Math.PI, 0, false)
  for (let i = 0; i < ny; i++) shape.absellipse(x1, -y + ry * (2 * i + 1), r, ry, -Math.PI / 2, Math.PI / 2, false)
  for (let i = nx - 1; i >= 0; i--) shape.absellipse(rx * (2 * i + 1), y, rx, r, 0, Math.PI, false)
  shape.lineTo(0, -y)
  const hole = (x: number, z: number) => shape.holes.push(new THREE.Path().absarc(x, z, 0.015, 0, Math.PI * 2, true) as THREE.Path)
  for (let i = 0; i < nx; i++) for (const edge of [-y - r * 0.5, y + r * 0.5]) hole(rx * (2 * i + 1), edge)
  for (let i = 0; i < ny; i++) hole(x1 + r * 0.5, -y + ry * (2 * i + 1))
  return shape
}

/** Contorno de corazón de ancho 1, el mismo que dibuja `heart` en 2D. */
function heartOutline(): THREE.Vector2[] {
  const curves = [
    [0, 0.26, -0.1, 0.5, -0.5, 0.5, -0.5, 0.14],
    [-0.5, 0.14, -0.5, -0.16, -0.16, -0.3, 0, -0.48],
    [0, -0.48, 0.16, -0.3, 0.5, -0.16, 0.5, 0.14],
    [0.5, 0.14, 0.5, 0.5, 0.1, 0.5, 0, 0.26],
  ]
  return curves.flatMap(([x0, y0, x1, y1, x2, y2, x3, y3]) => {
    const curve = new THREE.CubicBezierCurve(new THREE.Vector2(x0, y0), new THREE.Vector2(x1, y1), new THREE.Vector2(x2, y2), new THREE.Vector2(x3, y3))
    return curve.getPoints(14).slice(0, -1) // el último punto es el primero de la siguiente
  })
}

/** Esfera deformada: angosta en el nudo, inflada en la punta y con un pliegue al medio. */
function bowLoop(): THREE.BufferGeometry {
  const geometry = new THREE.SphereGeometry(1, 32, 22)
  const { position } = geometry.attributes
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = [(position.getX(i) + 1) / 2, position.getY(i), position.getZ(i)]
    const puff = x ** 0.75 * (1 - 0.1 * x)
    const crease = 0.035 * puff * Math.exp(-9 * y * y) * Math.sign(z)
    position.setXYZ(i, x * 0.4, y * puff * 0.2, z * puff * 0.115 - crease)
  }
  geometry.computeVertexNormals()
  return geometry
}

function bowTail(): THREE.BufferGeometry {
  const shape = new THREE.Shape()
  shape.moveTo(-0.03, 0)
  shape.quadraticCurveTo(-0.03, -0.15, -0.09, -0.27)
  shape.lineTo(-0.012, -0.225)
  shape.lineTo(0.07, -0.27)
  shape.quadraticCurveTo(0.06, -0.2, 0.04, 0)
  const options = { depth: 0.008, bevelThickness: 0.016, bevelSize: 0.016, bevelSegments: 4, curveSegments: 10 }
  return toCreasedNormals(new THREE.ExtrudeGeometry(shape, options), 0.7)
}
