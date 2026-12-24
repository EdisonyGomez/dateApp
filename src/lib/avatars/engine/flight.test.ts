import { describe, expect, it } from "vitest"
import { Flight, type Perch } from "./flight"

const me: Perch = { x: 100, y: 400 }
const partner: Perch = { x: 300, y: 400 }
const near = (flight: Flight, { x, y }: Perch) => Math.hypot(flight.x - x, flight.y - y)

/** deja pasar el tiempo cuadro a cuadro */
function fly(flight: Flight, perches: Perch[], seconds: number, each?: (time: number) => void) {
  for (let time = 0; time < seconds; time += 0.04) {
    flight.update(0.04, perches)
    each?.(time)
  }
}

describe("la mariposa que acompaña a los avatares", () => {
  it("llega volando desde arriba y se posa en uno de los dos", () => {
    const flight = new Flight(() => 0.5)
    flight.update(0.04, [me, partner])
    expect(flight.y).toBeLessThan(me.y - 100)
    fly(flight, [me, partner], 4)
    expect(flight.resting).toBe(true)
    expect(near(flight, me)).toBeLessThan(1)
  })

  it("va y viene entre los dos", () => {
    const flight = new Flight(() => 0.5)
    const visits: string[] = []
    fly(flight, [me, partner], 60, () => {
      if (!flight.resting) return
      const host = near(flight, me) < 2 ? "me" : "partner"
      if (visits.at(-1) !== host) visits.push(host)
    })
    expect(visits.length).toBeGreaterThan(3)
    expect(visits.slice(0, 4)).toEqual(["me", "partner", "me", "partner"])
  })

  it("con una sola persona sale a dar una vuelta y regresa con ella", () => {
    const flight = new Flight(() => 0.5)
    let farthest = 0
    let returns = 0
    let wasResting = false
    fly(flight, [me], 40, (time) => {
      if (time > 5) farthest = Math.max(farthest, near(flight, me))
      if (flight.resting && !wasResting) returns++
      wasResting = flight.resting
    })
    expect(farthest).toBeGreaterThan(40)
    expect(returns).toBeGreaterThan(1)
  })

  it("posada, se mueve con quien la lleva", () => {
    const flight = new Flight(() => 0.5)
    fly(flight, [me, partner], 4)
    const walking = { x: me.x + 6, y: me.y - 4 }
    flight.update(0.04, [walking, partner])
    expect(near(flight, walking)).toBeLessThan(0.01)
  })

  it("si los avatares aparecen en otra parte de la página, los alcanza enseguida", () => {
    const flight = new Flight(() => 0.5)
    fly(flight, [me, partner], 4)
    const farAway = { x: 700, y: 5400 }
    fly(flight, [farAway], 3)
    expect(near(flight, farAway)).toBeLessThan(2)
  })

  it("vuela sin saltos bruscos", () => {
    const flight = new Flight(() => 0.5)
    flight.update(0.04, [me, partner])
    let { x, y } = flight
    fly(flight, [me, partner], 40, () => {
      expect(Math.hypot(flight.x - x, flight.y - y)).toBeLessThan(45)
      ;({ x, y } = flight)
    })
  })

  it("aletea rápido al volar y despacio al posarse", () => {
    const beats = (flight: Flight) => {
      let turns = 0
      let before = flight.wings
      let rising = false
      fly(flight, [me], 1.2, () => {
        const isRising = flight.wings > before
        if (isRising !== rising) turns++
        rising = isRising
        before = flight.wings
      })
      return turns
    }
    const flight = new Flight(() => 0.5)
    const flying = beats(flight)
    fly(flight, [me], 3)
    expect(flight.resting).toBe(true)
    expect(beats(flight)).toBeLessThan(flying / 2)
  })
})
