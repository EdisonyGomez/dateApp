/** Un muñeco: huesos, ropa, cara y lo que lleva en la mano. No sabe dónde está ni qué hace (eso es actor.ts). */

import { Color, Group, Mesh, ShaderMaterial, SphereGeometry, Vector3, type Material } from "three"
import type { Look } from "../look"
import { EXPRESSIONS, isShut } from "./expressions"
import { Face } from "./face"
import type { FaceName, PropName } from "./moves"
import { REST, type Pose } from "./pose"
import type { Sculptor } from "./sculptor"
import { clamp, onFront } from "./sdf"
import { EYE, skull } from "./shapes"
import { solid, Toon, type Sway } from "./toon"
import {
  BODY_PARTS,
  BONES,
  HANDHELDS,
  LIMBS,
  bodyPieces,
  coatsFor,
  headPieces,
  irisColor,
  limbPaints,
  partsFor,
  skirtPieces,
  type Paint,
  type Piece,
} from "./wardrobe"

const DOWN = new Vector3(0, -1, 0)
const SIDES = [-1, 1] as const

/* ───────── ojos ───────── */

/** Pupila, iris que asoma abajo y dos brillos que no giran con la luz. */
const eyeMaterial = () =>
  new ShaderMaterial({
    toneMapped: false,
    uniforms: { iris: { value: new Color() }, button: { value: 0 } },
    vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
    fragmentShader: `uniform vec3 iris; uniform float button; varying vec3 vP;
      float spot(vec2 c, float r){ float d = length(vP.xy - c); float w = fwidth(d) + .01; return 1. - smoothstep(r - w, r + w, d); }
      void main(){
        vec3 dark = vec3(.045,.018,.036), c = dark;
        if (button < .5) {
          c = mix(c, iris, smoothstep(.15,-.75,vP.y) * .95 * (1. - smoothstep(.72,.8,length(vP.xy))));
          c = mix(c, iris * 1.7 + .12, .75 * spot(vec2(0.,-.62), .3));
          c = mix(c, dark, spot(vec2(0.,.02), .42));
        } else c = mix(dark, iris * .5, .35);
        c = mix(c, vec3(1.), spot(vec2(-.27,.4), button < .5 ? .3 : .26));
        c = mix(c, vec3(1.), spot(vec2(.36,-.2), .13));
        gl_FragColor = vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  })
const EYE_SIZE: Record<Look["eyes"], [width: number, height: number]> = {
  brillantes: [0.088, 0.122],
  pestanas: [0.088, 0.12],
  boton: [0.062, 0.07],
  serenos: [0.09, 0.098],
}
const eyeball = new SphereGeometry(1, 28, 20)

interface Eye {
  side: number
  group: Group
  ball: Mesh
  /** corazón o estrella en vez del ojo */
  symbol: Mesh | null
  at: Vector3
  normal: Vector3
}

/* ───────── extremidades ───────── */

interface Arm {
  side: number
  upper: Mesh
  fore: Mesh
  cuff: Mesh
  grip: Group
}
interface Leg {
  side: number
  hip: Group
  knee: Group
  foot: Group
  thigh: Mesh
  shin: Mesh
  cuff: Mesh
  sole: Mesh
}

/** vectores de trabajo: el brazo se calcula en cada cuadro */
const V = Array.from({ length: 6 }, () => new Vector3())

export class Avatar {
  readonly root = new Group()
  readonly pose: Pose = { ...REST }
  /** retraso de la melena y la falda */
  readonly sway: Sway = { value: new Vector3() }
  /** 1 = ojos abiertos */
  blink = 1
  look: Look

  readonly #sculptor: Sculptor
  readonly #rig = new Group()
  readonly #torso = new Group()
  readonly #clothes = new Group()
  readonly #skirt = new Group()
  readonly #neck = new Group()
  readonly #head = new Group()
  readonly #headgear = new Group()
  readonly #paints: Record<Paint, Toon>
  readonly #eyePaint = eyeMaterial()
  readonly #face: Face
  readonly #arms: Arm[]
  readonly #legs: Leg[]
  readonly #eyes: Eye[]
  #faceName: FaceName = "sereno"
  #holding: PropName | undefined

  /** Lo que hay que tener esculpido antes de crearlo o de vestirlo. */
  static partsFor = (look: Look) => [...BODY_PARTS, ...partsFor(look)]

  constructor(look: Look, sculptor: Sculptor) {
    this.look = look
    this.#sculptor = sculptor

    this.root.add(this.#rig)
    this.#rig.add(this.#torso)
    this.#torso.position.y = BONES.hip
    this.#torso.add(this.#clothes, this.#neck)
    this.#clothes.position.y = -BONES.hip
    this.#skirt.position.y = 0.55 - BONES.hip
    this.#torso.add(this.#skirt)
    this.#neck.position.y = BONES.neck - BONES.hip
    this.#neck.add(this.#head)
    this.#head.position.y = BONES.head - BONES.neck

    const swaying: Paint[] = ["hair", "skirt"]
    this.#paints = Object.fromEntries(
      Object.entries(coatsFor(look)).map(([paint, coat]) => [
        paint,
        new Toon(coat, swaying.includes(paint as Paint) ? this.sway : undefined),
      ]),
    ) as Record<Paint, Toon>

    this.#face = new Face(look)
    this.#head.add(this.#headgear, this.#face.mesh)
    this.#arms = SIDES.map((side) => this.#buildArm(side))
    this.#legs = SIDES.map((side) => this.#buildLeg(side))
    this.#eyes = SIDES.map((side) => this.#buildEye(side))
    this.wear(look)
  }

  /* ───────── armar ───────── */

  #part(name: keyof typeof LIMBS, paint: Paint, line: number) {
    return solid(this.#sculptor.mold(LIMBS[name]), this.#paints[paint], line)
  }

  #buildArm(side: number): Arm {
    const arm: Arm = {
      side,
      upper: this.#part("upperArm", "plain", 0.02),
      fore: this.#part("foreArm", "plain", 0.02),
      cuff: this.#part("sleeveCuff", "accent", 0.014),
      grip: new Group(),
    }
    const hand = this.#part("hand", "skin", 0.018)
    hand.position.y = -BONES.foreArm
    hand.rotation.y = side * 0.5
    arm.cuff.position.y = -BONES.foreArm + 0.03
    arm.fore.add(hand, arm.cuff)
    this.#torso.add(arm.upper, arm.fore, arm.grip)
    return arm
  }

  #buildLeg(side: number): Leg {
    const leg: Leg = {
      side,
      hip: new Group(),
      knee: new Group(),
      foot: new Group(),
      thigh: this.#part("thigh", "bottom", 0.02),
      shin: this.#part("shin", "bottom", 0.02),
      cuff: this.#part("ankleCuff", "bottom", 0.014),
      sole: this.#part("sole", "sole", 0.018),
    }
    leg.hip.position.set(side * 0.11, BONES.hip, 0)
    leg.knee.position.y = -BONES.thigh
    leg.foot.position.y = -BONES.shin
    leg.cuff.position.y = -BONES.shin + 0.09
    leg.foot.add(this.#part("shoe", "shoes", 0.018), leg.sole)
    leg.knee.add(leg.shin, leg.foot, leg.cuff)
    leg.hip.add(leg.thigh, leg.knee)
    this.#rig.add(leg.hip)
    return leg
  }

  #buildEye(side: number): Eye {
    const eye: Eye = {
      side,
      group: new Group(),
      ball: new Mesh(eyeball, this.#eyePaint),
      symbol: null,
      at: new Vector3(),
      normal: new Vector3(),
    }
    eye.group.add(eye.ball)
    this.#head.add(eye.group)
    return eye
  }

  #fill(group: Group, pieces: Piece[]) {
    group.clear()
    for (const { part, paint, line, position, rotation, scale = 1 } of pieces) {
      const mesh = solid(this.#sculptor.mold(part), this.#paints[paint], line)
      if (position) mesh.position.set(...position)
      if (rotation) mesh.rotation.set(...rotation, "YXZ")
      mesh.scale.setScalar(scale)
      group.add(mesh)
    }
  }

  /* ───────── vestir ───────── */

  /** Las piezas de `look` ya deben estar esculpidas. */
  wear(look: Look) {
    this.look = look
    for (const [paint, coat] of Object.entries(coatsFor(look))) this.#paints[paint as Paint].wear(coat)
    this.#eyePaint.uniforms.iris.value.set(irisColor(look))
    this.#eyePaint.uniforms.button.value = look.eyes === "boton" ? 1 : 0

    this.#fill(this.#clothes, bodyPieces(look))
    this.#fill(this.#skirt, skirtPieces(look))
    this.#fill(this.#headgear, headPieces(look))

    const limbs = limbPaints(look)
    const dye = (mesh: Mesh, paint: Paint) => (mesh.material = this.#paints[paint])
    for (const { upper, fore, cuff } of this.#arms) {
      dye(upper, limbs.upperArm)
      dye(fore, limbs.foreArm)
      cuff.visible = limbs.sleeveCuff !== null
      if (limbs.sleeveCuff) dye(cuff, limbs.sleeveCuff)
    }
    for (const { thigh, shin, cuff, sole } of this.#legs) {
      dye(thigh, limbs.leg)
      dye(shin, limbs.leg)
      dye(cuff, limbs.ankle)
      sole.visible = limbs.hasSole
    }

    const H = skull(look.shape)
    for (const eye of this.#eyes) {
      const spot = onFront(H, eye.side * EYE.x, EYE.y)
      eye.at.set(...spot.point)
      eye.normal.set(...spot.normal)
    }
    this.#face.wear(look)
    this.#showFace(this.#faceName)
  }

  show(face: FaceName) {
    if (face !== this.#faceName) this.#showFace(face)
  }

  #showFace(name: FaceName) {
    this.#faceName = name
    this.#face.show(name)
    const expression = EXPRESSIONS[name]
    const shape = expression.eyes === "heart" || expression.eyes === "star" ? expression.eyes : null
    const ready = shape && this.#sculptor.has([[shape]])
    for (const eye of this.#eyes) {
      eye.group.visible = !isShut(expression, eye.side)
      if (eye.symbol) eye.group.remove(eye.symbol)
      eye.symbol = null
      eye.ball.visible = !ready
      if (!ready) continue
      const heart = shape === "heart"
      eye.symbol = solid(this.#sculptor.mold([shape]), heart ? HEART_EYES : this.#paints.star, 0.09)
      eye.symbol.scale.setScalar(heart ? 0.145 : 0.125)
      eye.symbol.position.z = 0.035
      eye.group.add(eye.symbol)
    }
  }

  /** Pone algo en su mano derecha; si todavía no está esculpido, la deja vacía por ahora. */
  hold(name: PropName | undefined) {
    if (name === this.#holding) return
    const { grip } = this.#arms[1]
    if (!name) {
      grip.clear()
      this.#holding = undefined
      return
    }
    const { pieces, scale = 1 } = HANDHELDS[name]
    if (!this.#sculptor.has(pieces.map(({ part }) => part))) return
    grip.clear()
    this.#holding = name
    for (const { part, color, line } of pieces) grip.add(solid(this.#sculptor.mold(part), handheldPaint(color), line))
    grip.scale.setScalar(scale)
  }

  /* ───────── posar ───────── */

  /** Lleva `pose` a los huesos. */
  apply() {
    const p = this.pose
    const sit = clamp(p.sit)
    this.#rig.position.y = p.y - sit * (BONES.hip - 0.1)
    this.#rig.rotation.z = p.roll
    this.#rig.scale.set(1 - p.squash * 0.5, 1 + p.squash, 1 - p.squash * 0.5)
    this.#torso.rotation.set(p.lean, p.twist, p.tilt)
    this.#neck.rotation.set(p.headX - p.lean * 0.5, p.headY, p.headZ - p.tilt * 0.4)

    const [left, right] = this.#arms
    this.#reach(left, p.lx, p.ly, p.lz)
    this.#reach(right, p.rx, p.ry, p.rz)
    right.grip.rotation.set(p.propX, p.propY, p.propZ)
    this.#step(this.#legs[0], p.hipL, p.kneeL, sit)
    this.#step(this.#legs[1], p.hipR, p.kneeR, sit)
    this.#skirt.rotation.x = -sit * 0.62
    this.#skirt.scale.y = 1 - sit * 0.25

    const [width, height] = EYE_SIZE[this.look.eyes]
    const lid = EXPRESSIONS[this.#faceName].lid ?? 1
    for (const { group, ball, at, normal } of this.#eyes) {
      group.position.copy(at).addScaledVector(normal, -0.012)
      group.position.x += p.lookX * 0.022
      group.position.y += p.lookY * 0.018
      group.rotation.set(-normal.y * 0.5, normal.x * 0.7, 0)
      ball.scale.set(width, height * Math.max(this.blink * lid, 0.1), 0.042)
    }
  }

  #step({ side, hip, knee, foot }: Leg, lift: number, bend: number, sit: number) {
    hip.rotation.set(-lift - sit * 1.45, 0, side * this.pose.spread)
    knee.rotation.x = bend + sit * 1.4
    foot.rotation.x = lift * 0.5 - bend * 0.55
  }

  /** Lleva la mano al punto pedido y encuentra dónde queda el codo. */
  #reach({ side, upper, fore, grip }: Arm, x: number, y: number, z: number) {
    const { upperArm, foreArm } = BONES
    const shoulder = V[0].set(side * BONES.shoulderX, BONES.shoulderY - BONES.hip, 0)
    const toHand = V[1].set(x, y - BONES.hip, z).sub(shoulder)
    const distance = clamp(toHand.length(), 0.06, upperArm + foreArm - 0.004)
    const direction = toHand.normalize()
    const along = (upperArm ** 2 - foreArm ** 2 + distance ** 2) / (2 * distance)
    const bend = Math.sqrt(Math.max(upperArm ** 2 - along ** 2, 0))
    // el codo sale hacia afuera, abajo y atrás
    const pole = V[2].set(side * 0.9, -0.55, -0.35)
    pole.addScaledVector(direction, -pole.dot(direction)).normalize()
    const elbow = V[3].copy(shoulder).addScaledVector(direction, along).addScaledVector(pole, bend)
    const hand = V[4].copy(shoulder).addScaledVector(direction, distance)

    upper.position.copy(shoulder)
    upper.quaternion.setFromUnitVectors(DOWN, V[5].copy(elbow).sub(shoulder).normalize())
    fore.position.copy(elbow)
    fore.quaternion.setFromUnitVectors(DOWN, V[5].copy(hand).sub(elbow).normalize())
    grip.position.copy(hand).addScaledVector(V[5], 0.06)
  }

  /** Las mallas son del escultor y se quedan; aquí solo se sueltan los colores y la cara. */
  dispose() {
    this.root.removeFromParent()
    this.#face.dispose()
    for (const material of [this.#eyePaint, ...Object.values(this.#paints)] as Material[]) material.dispose()
  }
}

const HEART_EYES = new Toon({ color: "#ff4d79" })
const handheldPaints = new Map<string, Toon>()
const handheldPaint = (color: string): Toon => {
  if (!handheldPaints.has(color)) handheldPaints.set(color, new Toon({ color }))
  return handheldPaints.get(color)!
}
