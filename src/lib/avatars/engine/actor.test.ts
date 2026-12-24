import { beforeEach, describe, expect, it } from "vitest"
import { Actor } from "./actor"
import { fakePuppet } from "./fakePuppet"

const FRAME = 1 / 60
const run = (actor: Actor, seconds: number, still = false) => {
  for (let t = 0; t < seconds; t += FRAME) actor.update(FRAME, still)
}
const settled = async (promise: Promise<boolean>) => {
  let result: boolean | "pendiente" = "pendiente"
  void promise.then((value) => (result = value))
  await Promise.resolve()
  await Promise.resolve()
  return result
}

describe("Actor", () => {
  let actor: Actor
  beforeEach(() => {
    actor = new Actor("me", fakePuppet(), () => 0.5)
    actor.standAt(100, 400)
  })

  it("camina hasta donde le piden y avisa al llegar", async () => {
    const arrived = actor.walk(260)
    run(actor, 0.3)
    expect(actor.x).toBeGreaterThan(100)
    expect(actor.x).toBeLessThan(260)
    expect(await settled(arrived)).toBe("pendiente")
    run(actor, 3)
    expect(actor.x).toBe(260)
    expect(await settled(arrived)).toBe(true)
  })

  it("mira hacia donde camina", () => {
    void actor.walk(0)
    run(actor, 0.3)
    expect(actor.puppet.root.rotation.y).toBeLessThan(-0.5)
  })

  it("un gesto con duración termina solo y vuelve al reposo", async () => {
    const done = actor.do("saltar")
    run(actor, 0.5)
    expect(actor.puppet.pose.y).toBeGreaterThan(0)
    run(actor, 2)
    expect(await settled(done)).toBe(true)
    expect(actor.doing).toBe("quieto")
    expect(Math.abs(actor.puppet.pose.y)).toBeLessThan(0.01)
  })

  it("otro gesto interrumpe al anterior y se lo dice", async () => {
    const first = actor.do("saltar")
    void actor.do("saludar")
    expect(await settled(first)).toBe(false)
  })

  it("cae desde arriba y aterriza donde le tocaba", async () => {
    const landed = actor.land(300, 500, 260)
    expect(actor.top).toBe(240)
    run(actor, 2)
    expect(actor.top).toBe(500)
    expect(await settled(landed)).toBe(true)
  })

  it("sentado, dobla las piernas haga lo que haga", () => {
    actor.seated = true
    void actor.do("feliz")
    run(actor, 1)
    expect(actor.puppet.pose.sit).toBeCloseTo(1, 1)
    expect(actor.puppet.pose.y).toBeCloseTo(0, 2)
  })

  it("con movimiento reducido llega sin caminar ni caer", async () => {
    const arrived = actor.walk(260)
    actor.update(FRAME, true)
    expect(actor.x).toBe(260)
    expect(await settled(arrived)).toBe(true)
    void actor.land(50, 90, 300)
    actor.update(FRAME, true)
    expect(actor.top).toBe(90)
  })
})
