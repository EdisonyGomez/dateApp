import { describe, expect, it } from "vitest"
import { MOVES, gait, type MoveName } from "./moves"
import { REST, type Pose } from "./pose"

const names = Object.keys(MOVES) as MoveName[]
const SHOULDER = { x: 0.185, y: 0.765 }
const ARM = 0.325

describe("gestos", () => {
  it.each(names)("“%s” da una postura válida en cualquier momento", (name) => {
    for (let t = 0; t < 6; t += 0.07) {
      for (const side of [-1, 1] as const) {
        const pose = MOVES[name].pose(t, { side })
        for (const [joint, value] of Object.entries(pose)) {
          expect(REST).toHaveProperty(joint)
          expect(Number.isFinite(value), `${name}.${joint} en t=${t}`).toBe(true)
        }
        expect(Math.abs(pose.squash ?? 0)).toBeLessThan(0.2)
        expect(pose.y ?? 0).toBeGreaterThanOrEqual(-1e-9)
      }
    }
  })

  it("los de a dos son un espejo: cada quien usa la mano del lado de su pareja", () => {
    const [left, right] = [MOVES.manos.pose(1, { side: -1 }), MOVES.manos.pose(1, { side: 1 })]
    expect(left.lx).toBeCloseTo(-right.rx!)
    expect(left.rx).toBeUndefined()
  })

  it("dar la vuelta termina mirando al frente", () => {
    expect(MOVES.vuelta.pose(MOVES.vuelta.duration!, {}).spin).toBeCloseTo(Math.PI * 2)
  })
})

describe("caminar", () => {
  it("las piernas se alternan", () => {
    for (let phase = 0; phase < 6; phase += 0.3) {
      const { hipL, hipR } = gait(phase, false)
      expect(hipL! + hipR!).toBeCloseTo(0)
    }
  })
  it("correr abre más el paso", () => {
    expect(gait(1, true).hipL).toBeGreaterThan(gait(1, false).hipL!)
  })
})

it("en reposo las manos quedan al alcance del brazo", () => {
  const reach = Math.hypot(REST.rx - SHOULDER.x, REST.ry - SHOULDER.y, REST.rz)
  expect(reach).toBeLessThanOrEqual(ARM + 0.03)
  expect((REST as Pose).lx).toBe(-REST.rx)
})
