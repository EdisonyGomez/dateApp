import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { Home } from "../troupe"
import { Actor } from "./actor"
import { fakePuppet } from "./fakePuppet"
import { Reel } from "./reel"
import { ambientScene, deliverScene, pairScene, togetherScene, type Company } from "./scenes"

const home: Home = {
  scale: 80,
  spots: { me: { x: 130, y: 500 }, partner: { x: 260, y: 500 } },
  bench: { x: 195, y: 440 },
  mailbox: { x: 340, top: 400 },
  range: [60, 330],
  night: false,
}

function rehearse({ alone = false, random = (): number => 0.3 } = {}) {
  const actor = (role: "me" | "partner", x: number) => {
    const it = new Actor(role, fakePuppet(), random)
    it.scale = home.scale
    it.visible = true
    it.standAt(x, 500)
    return it
  }
  const me = actor("me", 130)
  const partner = alone ? null : actor("partner", 260)
  const said: string[] = []
  const bursts: number[] = []
  const company: Company = {
    me,
    partner,
    random,
    say: (role, text) => said.push(`${role}: ${text}`),
    burst: (x) => bursts.push(x),
  }
  return { company, me, partner, said, bursts, cast: partner ? [me, partner] : [me] }
}
type Rehearsal = ReturnType<typeof rehearse>

/** deja correr la escena cuadro a cuadro */
async function roll({ cast }: Rehearsal, seconds: number, each?: () => void) {
  for (let t = 0; t < seconds; t += 0.04) {
    for (const actor of cast) actor.update(0.04, false)
    await vi.advanceTimersByTimeAsync(40)
    each?.()
  }
}

describe("escenas", () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it.each(["abrazo", "beso", "baile", "choque", "manos"] as const)(
    "%s: se acercan y terminan separados, quietos y de frente",
    async (scene) => {
      const show = rehearse()
      let closest = Infinity
      let done = false
      void new Reel().play((take) => pairScene(show.company, take, scene)).then((completed) => (done = completed))
      await roll(show, 14, () => (closest = Math.min(closest, show.partner!.x - show.me.x)))
      expect(done).toBe(true)
      expect(closest).toBeLessThan(home.scale * 1.9)
      expect(show.partner!.x - show.me.x).toBeGreaterThan(home.scale * 1.5)
      expect([show.me.z, show.partner!.z, show.me.facing, show.partner!.facing]).toEqual([0, 0, 0, 0])
      expect(show.me.doing).toBe("quieto")
    },
  )

  it("quien manda el gesto es quien lo dice", async () => {
    const show = rehearse()
    void new Reel().play((take) => togetherScene(show.company, take, "beso", "partner", "Te mandé un beso", home))
    await roll(show, 1)
    expect(show.said).toEqual(["partner: Te mandé un beso"])
  })

  it("si estaban en la banca, se paran antes de empezar", async () => {
    const show = rehearse()
    for (const actor of show.cast) Object.assign(actor, { seated: true, y: 440 })
    void new Reel().play((take) => togetherScene(show.company, take, "abrazo", "me", "Un abrazo", home))
    await roll(show, 0.4)
    expect(show.cast.map(({ seated, y }) => [seated, y])).toEqual([
      [false, 500],
      [false, 500],
    ])
  })

  it("una escena nueva corta la anterior", async () => {
    const show = rehearse()
    const reel = new Reel()
    const results: boolean[] = []
    void reel.play((take) => pairScene(show.company, take, "baile")).then((completed) => results.push(completed))
    await roll(show, 1)
    void reel.play(async () => {}).then((completed) => results.push(completed))
    await roll(show, 8)
    expect(results.sort()).toEqual([false, true])
  })

  it("lleva la carta hasta el buzón y avisa cuando entra", async () => {
    const show = rehearse()
    const onArrive = vi.fn(() => expect(show.me.x).toBeGreaterThan(home.mailbox.x - home.scale))
    const letter = { isPrivate: false, text: "¡Carta para Mía!", reply: "La leo ya mismo", onArrive }
    void new Reel().play((take) => deliverScene(show.company, take, home, letter))
    await roll(show, 18)
    expect(onArrive).toHaveBeenCalledOnce()
    expect(show.said).toEqual(["me: ¡Carta para Mía!", "partner: La leo ya mismo"])
  })

  it("sin pareja, la carta también llega y nadie contesta", async () => {
    const show = rehearse({ alone: true })
    const onArrive = vi.fn()
    let done = false
    void new Reel()
      .play((take) => deliverScene(show.company, take, home, { isPrivate: true, text: "Guardada", reply: "", onArrive }))
      .then((completed) => (done = completed))
    await roll(show, 10)
    expect(done).toBe(true)
    expect(onArrive).toHaveBeenCalledOnce()
    expect(show.said).toEqual(["me: Guardada"])
  })

  it.each([false, true])("la vida propia no los saca de la escena ni los deja en el aire (solo: %s)", async (alone) => {
    let seed = 7
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    const show = rehearse({ alone, random })
    const reel = new Reel()
    const seen = new Set<string>()
    const ended = reel.play((take) => ambientScene(show.company, take, home))
    await roll(show, 240, () => {
      for (const actor of show.cast) {
        seen.add(actor.doing)
        expect(actor.x).toBeGreaterThanOrEqual(home.range[0] - 1)
        expect(actor.x).toBeLessThanOrEqual(home.range[1] + 1)
        expect(actor.y).toBe(actor.seated ? home.bench.y : 500)
      }
    })
    expect(seen.size).toBeGreaterThan(4)
    reel.cut()
    await vi.advanceTimersByTimeAsync(12000)
    expect(await ended).toBe(false)
  })
})
