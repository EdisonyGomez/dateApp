/** Un avatar en escena: dónde está, hacia dónde va y qué está haciendo. Las distancias son píxeles. */

import { Vector3, type Object3D } from "three"
import type { Role, Space } from "../troupe"
import { MOVES, carrying, gait, swing, type FaceName, type MoveName, type MoveOptions, type PropName } from "./moves"
import { REST, type Pose } from "./pose"
import { clamp } from "./sdf"

/** Lo que el actor mueve. */
export interface Puppet {
  readonly root: Object3D
  readonly pose: Pose
  readonly sway: { value: Vector3 }
  blink: number
  show(face: FaceName): void
  hold(prop: PropName | undefined): void
  apply(): void
}

interface Errand {
  x: number
  run: boolean
  carry?: PropName
}

const JOINTS = Object.keys(REST) as (keyof Pose)[]
const GRAVITY = 1500
const TOP_FALL = 760
/** la cámara los ve apenas desde arriba */
const CAMERA_TILT = 0.1

const damp = (from: number, to: number, rate: number, dt: number) => from + (to - from) * (1 - Math.exp(-rate * dt))

export class Actor {
  x = 0
  /** el piso donde se para */
  y = 0
  z = 0
  scale = 90
  facing = 0
  space: Space = "page"
  visible = false
  seated = false
  /** cuánto le falta para llegar al piso */
  drop = 0
  mood: FaceName = "sereno"
  /** a dónde mira, de -1 a 1 */
  gaze: { x: number; y: number } | null = null
  doing: MoveName = "quieto"

  #options: MoveOptions = {}
  #time = 0
  #errand: Errand | null = null
  #finish: ((completed: boolean) => void) | null = null
  #fall = 0
  #steps = 0
  #yaw = 0
  #nextBlink = 2
  #squash = 0
  #squashSpeed = 0
  #last = { x: 0, turn: 0 }
  #lag = new Vector3()
  #lagSpeed = new Vector3()

  constructor(
    readonly role: Role,
    readonly puppet: Puppet,
    private readonly random: () => number = Math.random,
  ) {}

  get busy() {
    return this.doing !== "quieto" || this.#errand !== null || this.drop > 0
  }
  /** dónde están sus pies ahora mismo */
  get top() {
    return this.y - this.drop
  }

  /* ───────── órdenes: cada una interrumpe a la anterior ───────── */

  /** Se cumple con `true` al acabar el gesto (de inmediato si se repite sin fin) o con `false` si otro lo corta. */
  do(move: MoveName, options: MoveOptions = {}): Promise<boolean> {
    return this.#begin(move, options, !MOVES[move].duration)
  }

  rest() {
    void this.#begin("quieto", {}, true)
  }

  walk(x: number, { run = false, carry }: Partial<Omit<Errand, "x">> = {}): Promise<boolean> {
    const arrival = this.#begin("quieto", {}, false)
    this.seated = false
    this.#errand = { x, run, carry }
    return arrival
  }

  /** Aparece `height` píxeles más arriba y cae hasta (x, y). */
  land(x: number, y: number, height: number): Promise<boolean> {
    const landing = this.#begin("flotar", {}, false)
    this.standAt(x, y)
    this.drop = Math.max(height, 1)
    this.#fall = 0
    return landing
  }

  standAt(x: number, y: number) {
    this.x = this.#last.x = x
    this.y = y
    this.drop = 0
  }

  bounce(strength = -2.4) {
    this.#squashSpeed += strength
  }

  #begin(move: MoveName, options: MoveOptions, endless: boolean): Promise<boolean> {
    this.#settle(false)
    this.doing = move
    this.#options = options
    this.#time = 0
    this.#errand = null
    if (endless) return Promise.resolve(true)
    return new Promise((resolve) => (this.#finish = resolve))
  }
  #settle(completed: boolean) {
    const finish = this.#finish
    this.#finish = null
    finish?.(completed)
  }
  #complete() {
    this.doing = "quieto"
    this.#time = 0
    this.#errand = null
    this.#settle(true)
  }

  /* ───────── cada cuadro ───────── */

  update(dt: number, still: boolean) {
    this.#time += dt
    const act =
      this.drop > 0 ? this.#falling(dt, still) : this.#errand ? this.#walking(this.#errand, dt, still) : this.#acting(still)
    const { face = this.mood, prop, facing = this.facing } = act
    const target = this.#look(act.pose)

    const { puppet } = this
    const { pose } = puppet
    for (const joint of JOINTS) {
      const goal = target[joint] ?? REST[joint]
      const rate = joint === "lookX" || joint === "lookY" ? 9 : 17
      pose[joint] = still ? goal : damp(pose[joint], goal, rate, dt)
    }
    const { spin = 0 } = target
    this.#yaw = still ? facing : damp(this.#yaw, facing, 10, dt)
    this.#trail(dt, this.#yaw + spin, still)

    puppet.blink = this.#blink(dt) && !still ? 0.08 : 1
    puppet.show(face)
    puppet.hold(prop)
    // el rebote se suma al dibujar, sin quedarse en la postura
    const kept = pose.squash
    pose.squash += this.#spring(dt)
    puppet.apply()
    pose.squash = kept
    puppet.root.rotation.set(CAMERA_TILT, this.#yaw + spin, 0)
    puppet.root.scale.setScalar(this.scale)
    puppet.root.visible = this.visible
  }

  #falling(dt: number, still: boolean): Act {
    this.#fall = Math.min(this.#fall + GRAVITY * dt, TOP_FALL)
    this.drop = still ? 0 : Math.max(this.drop - this.#fall * dt, 0)
    const pose = MOVES.flotar.pose(this.#time, {})
    if (!this.drop) {
      this.bounce(-3.2)
      this.#complete()
    }
    return { pose, face: "sorpresa" }
  }

  #walking({ x, run, carry }: Errand, dt: number, still: boolean): Act {
    const left = x - this.x
    if (still || Math.abs(left) < 1) {
      this.x = x
      this.#complete()
      return { pose: {} }
    }
    const direction = Math.sign(left)
    const step = Math.min(Math.abs(left), this.scale * (run ? 3.4 : 1.9) * dt)
    this.x += direction * step
    this.#steps += (step / this.scale) * 7
    const pose = { ...gait(this.#steps, run), ...(carry ? carrying : {}) }
    return { pose, face: "feliz", prop: carry, facing: direction * 1.05 }
  }

  #acting(still: boolean): Act {
    const { pose, duration, face, prop } = MOVES[this.doing]
    // sin movimiento, un instante representativo del gesto
    let target = pose(still ? 0.45 : this.#time, this.#options)
    if (this.seated) {
      const legs = still ? { kneeL: 0, kneeR: 0 } : swing(this.#time)
      const { squash = 0, roll = 0 } = target
      target = { ...target, sit: 1, y: 0, hipL: 0, hipR: 0, ...legs, squash: squash * 0.6, roll: roll * 0.4 }
    }
    if (duration && this.#time >= duration) this.#complete()
    return { pose: target, face, prop }
  }

  /** Cabeza y ojos siguen lo que pasa, salvo que el gesto ya los use. */
  #look(target: Partial<Pose>): Partial<Pose> {
    if (!this.gaze || "lookX" in target || this.#errand) return target
    const x = clamp(this.gaze.x, -1, 1)
    const y = clamp(this.gaze.y, -1, 1)
    const { headX = 0, headY = 0 } = target
    return { ...target, lookX: x, lookY: y, headY: headY + x * 0.42, headX: headX - y * 0.2 }
  }

  #spring(dt: number): number {
    this.#squashSpeed += (-this.#squash * 260 - this.#squashSpeed * 15) * dt
    this.#squash = clamp(this.#squash + this.#squashSpeed * dt, -0.24, 0.24)
    return this.#squash
  }

  /** La melena y la falda llegan un poco tarde a donde va el cuerpo. */
  #trail(dt: number, turn: number, still: boolean) {
    const speed = dt > 0 ? (this.x - this.#last.x) / dt / this.scale : 0
    const turning = dt > 0 ? (turn - this.#last.turn) / dt : 0
    const falling = this.drop > 0 ? this.#fall / this.scale : 0
    this.#last = { x: this.x, turn }
    if (still) return
    WANTED.set(
      clamp(-speed * 0.1 * Math.cos(this.#yaw) - turning * 0.02, -0.35, 0.35),
      clamp(falling * 0.07, 0, 0.6),
      clamp(-Math.abs(speed) * 0.1, -0.3, 0),
    )
    this.#lagSpeed.addScaledVector(WANTED.sub(this.#lag), 130 * dt).multiplyScalar(Math.exp(-9 * dt))
    this.#lag.addScaledVector(this.#lagSpeed, dt)
    this.puppet.sway.value.copy(this.#lag)
  }

  /** ¿tiene los ojos cerrados en este instante? */
  #blink(dt: number): boolean {
    this.#nextBlink -= dt
    if (this.#nextBlink < -0.13) this.#nextBlink = 1.6 + this.random() * 3.4
    return this.#nextBlink < 0
  }
}

interface Act {
  pose: Partial<Pose>
  face?: FaceName
  prop?: PropName
  facing?: number
}
const WANTED = new Vector3()
