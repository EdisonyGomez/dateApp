/** Traduce lo que pasa en la app ("se abrió el buscador") en caminatas, gestos y globos. */

import { textsNow } from "@/lib/i18n"
import { avatarLines } from "../lines"
import { COLORS, type Look, type LookField } from "../look"
import {
  ROLES,
  type Home,
  type Names,
  type PairScene,
  type Placement,
  type Role,
  type Spot,
  type Troupe,
  type Zone,
} from "../troupe"
import { Actor } from "./actor"
import { Avatar } from "./avatar"
import { Butterfly } from "./butterfly"
import type { FaceName, MoveName } from "./moves"
import { Companion, type Touch } from "./overlay"
import { Reel } from "./reel"
import {
  ambientScene,
  confettiAt,
  deliverScene,
  greetScene,
  heartsFrom,
  pairScene,
  togetherScene,
  type Company,
  type Delivery,
} from "./scenes"
import type { Sculptor } from "./sculptor"
import { Stage, type Burst, type Performer, type StageOptions } from "./stage"
import { EXTRA_PARTS } from "./wardrobe"

const pick = <T>(options: readonly T[]): T => options[Math.floor(Math.random() * options.length)]

/** segundos que siguen mirando el dedo después de que se mueve */
const ATTENTION = 2.6
const CALM_FRAME = 30

/** cómo luce cada cosa que se prueba en el taller */
const SHOW_OFF: Partial<Record<LookField | "todo", MoveName[]>> = {
  todo: ["vuelta"],
  hair: ["vuelta", "saltar"],
  hat: ["vuelta", "saltar"],
  outfit: ["estrenar"],
  top: ["estrenar"],
  print: ["estrenar"],
  bottom: ["estrenar"],
  shoes: ["estrenar"],
  neck: ["estrenar"],
}

export class Director implements Troupe, Company {
  readonly #stage: Stage
  readonly #reel = new Reel()
  readonly #cast = new Map<Role, { actor: Performer; companion: Companion }>()
  readonly #events = new AbortController()
  /** con movimiento reducido no hay */
  readonly #butterfly: Butterfly | null

  #casting: Promise<void> = Promise.resolve()
  /** cuenta los cambios de aspecto: el que tardó en esculpirse no pisa a uno más nuevo */
  #fitting = 0
  #zone: Zone | null = null
  #placement: Placement | null = null
  #home: Home | null = null
  #watched: Element | null = null
  #pointer = { x: 0, y: 0, at: -Infinity }
  #closed = false
  #loop = 0
  #typing = 0

  constructor(
    private readonly layer: HTMLElement,
    private readonly sculptor: Sculptor,
    private readonly options: StageOptions,
  ) {
    this.#stage = new Stage(sculptor, options)
    layer.prepend(this.#stage.canvas)
    this.#butterfly = options.still ? null : new Butterfly(layer)
    const point = ({ clientX, clientY }: PointerEvent) => (this.#pointer = { x: clientX, y: clientY, at: performance.now() })
    for (const event of ["pointermove", "pointerdown"] as const) {
      addEventListener(event, point, { passive: true, signal: this.#events.signal })
    }
    this.#run()
  }

  /* ───────── compañía (lo que usan las escenas) ───────── */

  get me() {
    return this.#cast.get("me")!.actor
  }
  get partner() {
    return this.#cast.get("partner")?.actor ?? null
  }
  random = Math.random
  burst(x: number, y: number, options: Burst) {
    this.#stage.burst(x, y, options)
  }
  say(role: Role, text: string, seconds = 3.2) {
    const member = this.#cast.get(role)
    if (member?.actor.visible) member.companion.say(text, seconds)
  }

  /* ───────── quiénes ───────── */

  cast(looks: Record<Role, Look | null>, names: Names): Promise<void> {
    this.#casting = this.#recast(looks, names)
    return this.#casting
  }

  async #recast(looks: Record<Role, Look | null>, names: Names) {
    const fitting = ++this.#fitting
    const wanted = ROLES.flatMap((role) => looks[role] ?? [])
    await this.sculptor.load(wanted.flatMap(Avatar.partsFor))
    if (this.#closed || fitting !== this.#fitting) return
    for (const role of ROLES) {
      const look = looks[role]
      const member = this.#cast.get(role)
      if (!look) this.#dismiss(role)
      else if (!member) this.#hire(role, look)
      else if (JSON.stringify(member.actor.puppet.look) !== JSON.stringify(look)) member.actor.puppet.wear(look)
      const companion = this.#cast.get(role)?.companion
      if (companion) companion.name = names[role]
    }
    // objetos de la mano y corazones: llegan mientras los avatares ya se ven
    void this.sculptor.load(EXTRA_PARTS).catch((error) => console.warn("Sin objetos para los avatares:", error))
  }

  #hire(role: Role, look: Look) {
    const actor = new Actor(role, new Avatar(look, this.sculptor)) as Performer
    const companion = new Companion(this.layer, actor, {
      onLift: () => this.#lift(),
      onTouch: (who, how) => this.#touched(who, how),
      isBesidePartner: () => this.#side() !== null && this.#side()! < actor.scale * 1.5,
    })
    this.#cast.set(role, { actor, companion })
    this.#stage.add(actor)
    const spot = this.#placement?.spots[role]
    if (spot) this.#settle(actor, spot, this.#placement!, true)
  }
  #dismiss(role: Role) {
    const member = this.#cast.get(role)
    if (!member) return
    this.#reel.cut()
    member.companion.dispose()
    this.#stage.remove(member.actor)
    this.#cast.delete(role)
  }

  async tryOn(look: Look, field: LookField | "todo") {
    await this.#casting
    const fitting = ++this.#fitting
    await this.sculptor.load(Avatar.partsFor(look))
    if (this.#closed || fitting !== this.#fitting || !this.#cast.has("me")) return
    const { me, partner } = this
    me.puppet.wear(look)
    void me.do(pick(SHOW_OFF[field] ?? ["saludar"]))
    heartsFrom(me, this, { count: 5, colors: [COLORS[look.accent], "#ff9dba", "#ffd35c"], size: me.scale * 0.07 })
    if (partner?.visible) this.act("partner", pick(["emocionado", "feliz"]), { thenRest: true })
  }

  /* ───────── dónde ───────── */

  place(zone: Zone, placement: Placement, again = false) {
    const moved = zone !== this.#zone || again
    this.#zone = zone
    this.layer.dataset.zone = zone
    const before = this.#placement?.spots
    this.#placement = placement
    if (moved) {
      this.#reel.cut()
      this.#watched = null
      this.#cast.forEach(({ companion }) => companion.quiet())
    }
    for (const [role, { actor, companion }] of this.#cast) {
      if (companion.dragging) continue
      const spot = placement.spots[role]
      if (!spot) {
        actor.visible = false
        actor.rest()
        continue
      }
      this.#settle(actor, spot, placement, moved || !actor.visible || before?.[role]?.key !== spot.key)
    }
  }

  #settle(actor: Performer, spot: Spot, { scale, space = "page" }: Placement, arrive: boolean) {
    actor.scale = scale * (spot.size ?? 1)
    actor.space = space
    if (!arrive) {
      // mismo lugar: solo se acomoda si la página se movió debajo
      if (this.#zone !== "casa") {
        actor.x = spot.x
        actor.y = spot.y
      }
      return
    }
    Object.assign(actor, { z: spot.depth ?? 0, facing: spot.facing ?? 0, visible: true, mood: "sereno", seated: false })
    void actor.land(spot.x, spot.y, spot.from ?? 280).then((landed) => {
      if (!landed) return
      actor.seated = !!spot.seated
      if (spot.act) void actor.do(spot.act)
    })
  }

  leave() {
    this.place("cartas", { scale: 60, spots: { me: null, partner: null } }, true)
  }

  /* ───────── escenas ───────── */

  live(home: Home) {
    this.#home = home
    void this.#reel.play(async (take) => {
      await take.until(this.#casting)
      if (this.options.still || !this.#cast.has("me")) return
      await ambientScene(this, take, home)
    })
  }

  async #perform(home: Home, scene: Parameters<Reel["play"]>[0]): Promise<boolean> {
    this.#home = home
    const completed = await this.#reel.play(async (take) => {
      await take.until(this.#casting)
      if (this.#cast.has("me")) await scene(take)
    })
    if (completed && !this.#closed) this.live(home)
    return completed
  }

  async greet(home: Home) {
    await this.#perform(home, (take) => greetScene(this, take, home))
  }
  together(scene: PairScene, by: Role, text: string, home: Home) {
    return this.#perform(home, (take) => togetherScene(this, take, scene, by, text, home))
  }
  async deliver(home: Home, letter: Delivery) {
    let arrived = false
    const onArrive = () => {
      arrived = true
      letter.onArrive?.()
    }
    await this.#perform(home, (take) => deliverScene(this, take, home, { ...letter, onArrive }))
    if (!arrived) letter.onArrive?.()
  }

  /* ───────── reacciones sueltas ───────── */

  act(role: Role, move: MoveName, { mood, thenRest = false }: { mood?: FaceName; thenRest?: boolean } = {}) {
    const actor = this.#cast.get(role)?.actor
    if (!actor?.visible || actor.drop > 0) return
    if (mood) actor.mood = mood
    void actor.do(move)
    if (thenRest) setTimeout(() => actor.doing === move && actor.rest(), 1500)
  }

  typing() {
    if (!this.#cast.has("me")) return
    const { me, partner } = this
    if (me.drop > 0) return
    if (me.doing !== "escribir" || !this.#typing) void me.do("escribir", { speed: 1.6 })
    if (partner && partner.doing !== "asomarse" && !partner.drop) {
      partner.facing = -0.5
      void partner.do("asomarse")
    }
    clearTimeout(this.#typing)
    this.#typing = window.setTimeout(() => {
      this.#typing = 0
      if (this.#zone === "escritorio") this.act("me", "pensar")
    }, 1600)
  }

  hearts(x: number, y: number) {
    this.burst(x, y, { count: 8, every: 0.05, up: 150, spread: 90 })
  }
  confetti(x: number, y: number) {
    confettiAt(this, x, y)
  }
  turn(radians: number) {
    if (this.#cast.has("me")) this.me.facing = radians
  }
  watch(element: Element | null) {
    this.#watched = element
  }

  #lift() {
    this.#reel.cut()
    this.#cast.forEach(({ actor, companion }) => {
      companion.quiet()
      actor.rest()
    })
  }

  /** distancia entre los dos, o null si no están los dos */
  #side(): number | null {
    const { partner } = this
    return partner?.visible ? Math.abs(this.me.x - partner.x) : null
  }

  #touched(role: Role, how: Touch) {
    const { actor } = this.#cast.get(role)!
    const other = role === "me" ? this.partner : this.me
    if (this.#zone === "taller") return void actor.do(pick(["saltar", "vuelta", "saludar"]))
    if (this.#zone === "escritorio") {
      this.act(role, "reir")
      const lines = textsNow(avatarLines)
      return this.say(role, role === "me" ? lines.hushWriting : lines.isItForMe)
    }
    if (this.#zone !== "casa" || !this.#home) {
      this.say(role, pick(textsNow(avatarLines)[role]))
      const before = actor.doing
      void actor.do(actor.seated ? "saludar" : "saltar").then((done) => done && actor.do(before))
      return
    }
    void this.#perform(this.#home, async (take) => {
      if (how === "junto") return pairScene(this, take, pick(["abrazo", "beso"] as const), role)
      actor.facing = 0
      if (how === "toque") this.say(role, pick(textsNow(avatarLines)[role]))
      await take.until(actor.do(how === "suelto" ? "reir" : pick(["saltar", "vuelta", "saludar", "reir", "sorpresa"])))
      if (other?.visible && Math.random() < 0.5) await take.until(other.do("reir"))
    })
  }

  /* ───────── cada cuadro ───────── */

  #run() {
    let drawn = 0
    let scroll = -1
    let wasEmpty = false
    const tick = (now: number) => {
      this.#loop = requestAnimationFrame(tick)
      if (document.hidden) return
      const scrolled = scroll !== scrollY
      scroll = scrollY
      const dragging = [...this.#cast.values()].some(({ companion }) => companion.dragging)
      const lively = (this.#stage.awake && !this.options.economy) || scrolled || dragging
      if (!lively && now - drawn < CALM_FRAME) return
      // sin nadie en pantalla se dibuja una vez más, para borrar, y ya
      const { empty } = this.#stage
      if (empty && wasEmpty) return
      wasEmpty = empty
      const seconds = Math.min((now - drawn) / 1000, 0.1)
      drawn = now
      this.#aim(now)
      this.#stage.frame(now)
      this.#cast.forEach(({ companion }) => companion.follow())
      this.#butterfly?.follow(
        seconds,
        [...this.#cast.values()].map(({ actor }) => actor),
      )
    }
    this.#loop = requestAnimationFrame(tick)
  }

  /** Miran lo que se está usando, el dedo, a la mariposa si pasa volando o a su pareja. */
  #aim(now: number) {
    const attentive = now - this.#pointer.at < ATTENTION * 1000
    const target = this.#watched?.isConnected ? this.#watched.getBoundingClientRect() : null
    const butterfly = this.#butterfly?.flyingAt
    for (const [role, { actor }] of this.#cast) {
      const eyes = actor.y - (actor.space === "page" ? scrollY : 0) - actor.scale * 1.35
      const other = role === "me" ? this.partner : this.me
      if (target) {
        actor.gaze = { x: (target.left + target.width / 2 - actor.x) / 260, y: (eyes - target.top - target.height / 2) / 220 }
      } else if (attentive) actor.gaze = { x: (this.#pointer.x - actor.x) / 260, y: (eyes - this.#pointer.y) / 220 }
      else if (butterfly && Math.abs(butterfly.x - actor.x) < actor.scale * 4) {
        actor.gaze = { x: (butterfly.x - actor.x) / 200, y: (eyes - butterfly.y + scrollY) / 200 }
      } else if (other?.visible && Math.abs(other.x - actor.x) < actor.scale * 5) {
        actor.gaze = { x: Math.sign(other.x - actor.x) * 0.55, y: 0.05 }
      } else actor.gaze = null
    }
  }

  dispose() {
    this.#closed = true
    this.#reel.cut()
    this.#events.abort()
    cancelAnimationFrame(this.#loop)
    clearTimeout(this.#typing)
    this.#cast.forEach(({ companion }) => companion.dispose())
    this.#butterfly?.dispose()
    this.#stage.dispose()
  }
}
