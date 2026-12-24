/** El vuelo de la mariposa de papel que va y viene entre los avatares. Solo cuentas: quien la dibuja es otro. */

/** dónde se puede posar, en píxeles */
export interface Perch {
  x: number
  y: number
}

/** más lejos que esto no los persigue: reaparece cerca, por arriba */
const TOO_FAR = 700
const ENTRANCE = { x: 110, y: 240 }
const EAGERNESS = 2.6
/** cuánto se queda quieta, en segundos: [mínimo, además] */
const STAY = [4, 6] as const

export class Flight {
  x = 0
  y = 0
  /** 0 = alas abiertas, 1 = cerradas */
  wings = 0
  /** hacia dónde se inclina al avanzar, de −1 a 1 */
  lean = 0
  resting = false

  #host = 0
  #time = 0
  #beat = 0
  #leaveAt = 0
  /** paseo cuando no hay a quién más visitar */
  #stroll: Perch | null = null
  #started = false

  constructor(private readonly random: () => number = Math.random) {}

  update(dt: number, perches: Perch[]) {
    if (perches.length === 0) return
    this.#time += dt
    this.#host %= perches.length
    const host = perches[this.#host]
    if (!this.#started || Math.hypot(host.x - this.x, host.y - this.y) > TOO_FAR) this.#appearNear(host)

    if (this.resting) {
      if (this.#time < this.#leaveAt) Object.assign(this, { x: host.x, y: host.y })
      else this.#depart(perches, host)
    }
    if (!this.resting) this.#fly(dt, perches[this.#host])

    this.#beat += dt * (this.resting ? 1.7 : 15)
    this.wings = (1 - Math.cos(this.#beat)) / 2
    this.lean *= this.resting ? 0.8 : 1
  }

  #appearNear(host: Perch) {
    const side = this.random() < 0.5 ? -1 : 1
    Object.assign(this, { x: host.x + side * ENTRANCE.x, y: host.y - ENTRANCE.y, resting: false })
    this.#stroll = null
    this.#started = true
  }

  #depart(perches: Perch[], host: Perch) {
    this.resting = false
    this.#host = (this.#host + 1) % perches.length
    if (perches.length > 1) return
    const side = this.random() < 0.5 ? -1 : 1
    this.#stroll = { x: side * (60 + this.random() * 60), y: -30 - this.random() * 50 }
  }

  #fly(dt: number, host: Perch) {
    const goal = this.#stroll ? { x: host.x + this.#stroll.x, y: host.y + this.#stroll.y } : host
    const dx = goal.x - this.x
    const distance = Math.hypot(dx, goal.y - this.y)
    // va en arco y dando saltitos, que se apagan al llegar
    const arc = Math.min(Math.abs(dx) * 0.4, 70)
    const flutter = Math.sin(this.#time * 7) * Math.min(distance * 0.25, 16)
    const step = 1 - Math.exp(-dt * EAGERNESS)
    this.x += dx * step
    this.y += (goal.y - arc + flutter - this.y) * step
    this.lean += (Math.max(-1, Math.min(1, dx / 90)) - this.lean) * 0.15

    if (this.#stroll ? distance > 24 : distance > 3) return
    if (this.#stroll) this.#stroll = null
    else {
      this.resting = true
      this.#leaveAt = this.#time + STAY[0] + this.random() * STAY[1]
      Object.assign(this, { x: host.x, y: host.y })
    }
  }
}
