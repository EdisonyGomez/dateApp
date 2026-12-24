/** Coreografías. Cada una pide permiso a su toma antes de seguir: si empezó otra escena, se corta ahí. */

import { textsNow } from "@/lib/i18n"
import { avatarLines } from "../lines"
import type { Home, PairScene, Role } from "../troupe"
import type { Actor } from "./actor"
import type { MoveName, Side } from "./moves"
import type { Burst } from "./stage"

/** Con qué cuenta una escena. */
export interface Company {
  readonly me: Actor
  /** null si no hay pareja vinculada */
  readonly partner: Actor | null
  say(role: Role, text: string, seconds?: number): void
  burst(x: number, y: number, options: Burst): void
  random(): number
}

/** Una escena en curso. */
export interface Take {
  /** espera algo y sigue, salvo que otra escena haya empezado */
  until<T>(event: Promise<T>): Promise<T>
  pause(seconds: number): Promise<void>
  later(seconds: number, action: () => void): void
}

/** separación entre los dos cuando están de pie, en unidades del muñeco */
const APART = 0.8
const PARTY = ["#ff5c86", "#ffd35c", "#8fc4ff", "#b79bf0"]

const pick = <T>(options: readonly T[], random: () => number): T => options[Math.floor(random() * options.length)]
const together = (promises: Promise<boolean>[]) => Promise.all(promises)

export const heartsFrom = (
  { x, y, scale, space }: Actor,
  company: Pick<Company, "burst">,
  options: Burst & { high?: number } = {},
) => {
  const { high = 1.7, ...burst } = options
  company.burst(x, y - scale * high, { space, size: scale * 0.15, up: scale * 1.3, spread: scale * 1.3, ...burst })
}

/** Se paran en el piso y esperan a caer del todo antes de empezar. */
async function gather({ me, partner }: Company, take: Take, home: Home) {
  for (const actor of [me, partner]) {
    if (!actor) continue
    // la escena anterior pudo cortarse a la mitad
    actor.z = actor.facing = 0
    if (!actor.seated || actor.drop > 0) continue
    actor.seated = false
    actor.y = home.spots.me!.y
    actor.rest()
  }
  while (me.drop > 0 || (partner && partner.drop > 0)) await take.pause(0.1)
}

/** el de la izquierda y el de la derecha */
const sides = (me: Actor, partner: Actor) => (me.x <= partner.x ? [me, partner] : [partner, me])

/* ───────── de a dos ───────── */

const GAPS: Record<PairScene | "manos", number> = { abrazo: 0.53, beso: 0.6, choque: 0.66, manos: 0.64, baile: 0.9 }

/** Se acercan, hacen algo juntos y vuelven a separarse. `by`: quién da el beso. */
export async function pairScene(company: Company, take: Take, scene: PairScene | "manos", by: Role = "me") {
  const { me, partner } = company
  if (!partner) return
  const [left, right] = sides(me, partner)
  const { scale, space } = left
  const middle = (left.x + right.x) / 2
  const gap = GAPS[scene] * scale
  const between = (high: number, burst: Burst) => company.burst(middle, left.y - scale * high, { space, ...burst })

  await take.until(
    together([left.walk(middle - gap, { run: scene !== "manos" }), right.walk(middle + gap, { run: scene !== "manos" })]),
  )
  if (scene === "abrazo") {
    // uno queda delante del otro para que los brazos se crucen
    left.z = 0.45 * scale
    right.z = -0.45 * scale
    left.facing = 0.55
    right.facing = -0.55
    between(1.7, { count: 7, every: 0.3, size: scale * 0.15, up: scale * 1.3, spread: scale * 1.3 })
    await take.until(together([left.do("abrazo", { side: 1 }), right.do("abrazo", { side: -1 })]))
  }
  if (scene === "beso") {
    const [kisser, kissed] = by === "me" ? [me, partner] : [partner, me]
    const side: Side = kisser === left ? 1 : -1
    kisser.facing = side * 1.25
    kissed.facing = 0
    void kissed.do("besado")
    take.later(0.6, () => heartsFrom(kissed, company, { count: 5, every: 0.12 }))
    await take.until(kisser.do("besar", { side }))
    await take.until(kissed.do("reir"))
  }
  if (scene === "choque") {
    left.facing = 0.35
    right.facing = -0.35
    take.later(0.42, () =>
      between(1, { count: 6, colors: ["#ffd35c", "#ffffff"], size: scale * 0.09, up: scale, spread: scale * 2 }),
    )
    await take.until(together([left.do("chocar", { side: 1 }), right.do("chocar", { side: -1 })]))
  }
  if (scene === "baile") {
    left.facing = 0.2
    right.facing = -0.2
    void left.do("bailar")
    void right.do("bailar")
    between(1.7, {
      count: 9,
      every: 0.45,
      colors: ["#ffd35c", "#ff9dba", "#8fc4ff"],
      size: scale * 0.15,
      up: scale * 1.3,
      spread: scale * 1.3,
    })
    await take.pause(5)
  }
  if (scene === "manos") {
    void left.do("manos", { side: 1 })
    void right.do("manos", { side: -1 })
    await take.pause(4)
  }
  for (const actor of [left, right]) {
    actor.facing = 0
    actor.z = 0
    actor.rest()
  }
  const far = Math.max(APART * scale + 6, gap)
  await take.until(together([left.walk(middle - far), right.walk(middle + far)]))
}

export async function togetherScene(company: Company, take: Take, scene: PairScene, by: Role, text: string, home: Home) {
  await gather(company, take, home)
  company.say(by, text, 2.8)
  await pairScene(company, take, scene, by)
}

/* ───────── momentos de la app ───────── */

export async function greetScene(company: Company, take: Take, home: Home) {
  const { me, partner } = company
  await gather(company, take, home)
  void me.do("saludar")
  await take.pause(0.4)
  void partner?.do("saludar")
  company.say("me", textsNow(avatarLines).howWasYourDay, 5)
  await take.pause(2.6)
}

export interface Delivery {
  isPrivate: boolean
  text: string
  reply: string
  /** la carta entró al buzón */
  onArrive?: () => void
}

export async function deliverScene(company: Company, take: Take, home: Home, { isPrivate, text, reply, onArrive }: Delivery) {
  const { me, partner } = company
  const { scale, spots, mailbox } = home
  const middle = partner ? (spots.me!.x + spots.partner!.x) / 2 : spots.me!.x
  await gather(company, take, home)
  void partner?.walk(middle - 1.1 * scale)
  company.say("me", text, 3)
  await take.until(me.walk(mailbox.x - scale * 0.45, { run: true, carry: "carta" }))
  await take.until(me.do("entregar"))
  onArrive?.()
  company.burst(mailbox.x + scale * 0.25, mailbox.top + 10, { count: 9, every: 0.03, up: 170, spread: 120 })
  await take.until(me.do("vuelta"))
  if (!partner) {
    await take.until(me.walk(middle))
    return
  }
  await take.until(together([me.walk(middle + APART * scale), partner.walk(middle - APART * scale)]))
  await pairScene(company, take, isPrivate ? "choque" : pick(["abrazo", "beso"] as const, company.random), "partner")
  company.say("partner", reply, 3)
}

/* ───────── vida propia ───────── */

type Pastime =
  | "saludo"
  | "banca"
  | "abrazo"
  | "perseguir"
  | "baile"
  | "leer"
  | "manos"
  | "choque"
  | "pasear"
  | "bailar solo"
  | "pensar"
const PASTIMES: Record<"day" | "night" | "alone", readonly Pastime[]> = {
  day: ["banca", "abrazo", "perseguir", "baile", "leer", "manos", "choque", "saludo", "pasear"],
  night: ["banca", "abrazo", "leer", "manos", "saludo"],
  alone: ["banca", "leer", "pasear", "bailar solo", "pensar"],
}

const toward = (from: Actor, to: Actor) => Math.sign(to.x - from.x)

/** Lo que hacen mientras nadie toca nada: una cosa cada tanto, para siempre. */
export async function ambientScene(company: Company, take: Take, home: Home): Promise<never> {
  const { random, partner } = company
  await gather(company, take, home)
  const options = PASTIMES[!partner ? "alone" : home.night ? "night" : "day"]
  for (;;) {
    await take.pause(1.6 + random() * 2.4)
    await pastime(pick(options, random), company, take, home)
  }
}

async function pastime(what: Pastime, company: Company, take: Take, home: Home) {
  const { me, partner, random } = company
  if (what === "abrazo" || what === "choque" || what === "baile" || what === "manos") {
    return pairScene(company, take, what, pick(["me", "partner"] as const, random))
  }
  if (what === "banca") return benchScene(company, take, home)

  const lead = partner ? pick([me, partner], random) : me
  const other = !partner ? null : lead === me ? partner : me
  if (what === "saludo" && other) {
    lead.facing = toward(lead, other) * 0.7
    void lead.do("saludar")
    await take.pause(0.8)
    other.facing = toward(other, lead) * 0.7
    await take.until(other.do("reir"))
    lead.facing = other.facing = 0
  }
  if (what === "leer") {
    void lead.do("leer")
    await take.pause(1)
    if (other) other.facing = toward(other, lead) * 0.6
    await take.pause(5)
    lead.rest()
    if (other) other.facing = 0
  }
  if (what === "pasear") {
    const start = lead.x
    const goLeft = other ? lead.x < other.x : random() < 0.5
    await take.until(lead.walk(home.range[goLeft ? 0 : 1]))
    await take.until(lead.do(pick<MoveName>(["saltar", "vuelta"], random)))
    await take.until(lead.walk(start))
  }
  if (what === "perseguir" && other) {
    const [left, right] = sides(lead, other)
    const starts = [left.x, right.x]
    const behind = APART * 1.7 * home.scale
    void right.walk(home.range[1], { run: true })
    await take.pause(0.35)
    await take.until(left.walk(home.range[1] - behind, { run: true }))
    void left.walk(home.range[0], { run: true })
    await take.pause(0.35)
    await take.until(right.walk(home.range[0] + behind, { run: true }))
    await take.until(together([left.do("reir"), right.do("reir")]))
    await take.until(together([left.walk(starts[0]), right.walk(starts[1])]))
  }
  if (what === "bailar solo") {
    void me.do("bailar")
    await take.pause(4)
    me.rest()
  }
  if (what === "pensar") {
    void me.do("pensar")
    await take.pause(4)
    me.rest()
  }
}

/** Se sientan un rato en la banca; de noche a veces se duermen. */
async function benchScene(company: Company, take: Take, { bench, night, spots }: Home) {
  const { me, partner, random } = company
  const sitters = partner ? sides(me, partner) : [me]
  const starts = sitters.map(({ x }) => x)
  const seat = (i: number) => bench.x + (partner ? (i ? 0.62 : -0.62) * me.scale : 0)

  await take.until(together(sitters.map((actor, i) => actor.walk(seat(i)))))
  for (const actor of sitters) {
    actor.y = bench.y
    actor.seated = true
    actor.bounce(-1.6)
  }
  const asleep = night && random() < 0.6
  sitters.forEach((actor, i) => {
    const awake: MoveName = i ? "tranquilo" : pick<MoveName>(["leer", "feliz", "enamorado"], random)
    void actor.do(asleep ? "dormir" : awake)
  })
  if (!asleep) heartsFrom(sitters[sitters.length - 1], company, { count: 3, every: 0.8 })
  await take.pause(9)
  for (const actor of sitters) {
    actor.rest()
    actor.seated = false
    actor.y = spots.me!.y
    actor.bounce(-1.6)
  }
  await take.until(together(sitters.map((actor, i) => actor.walk(starts[i]))))
}

export function confettiAt(company: Pick<Company, "burst">, x: number, y: number) {
  company.burst(x, y, { count: 16, every: 0.02, colors: PARTY, size: 14, up: 220, spread: 240 })
}
