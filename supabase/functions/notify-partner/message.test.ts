import { describe, expect, it } from "vitest"
import { planMessage } from "./message.ts"

const dinner = { id: "p1", title: "Cena", is_task: false, all_day: false, time: "19:30" }

describe("aviso de un plan nuevo", () => {
  it("cuenta quién agregó qué, en el idioma de quien lo recibe", () => {
    expect(planMessage({ author: "Ana", plan: dinner, language: "es" })).toMatchObject({
      title: "Ana agregó un plan 💕",
      body: "Cena · 19:30",
    })
    expect(planMessage({ author: "Ana", plan: dinner, language: "en" }).title).toBe("Ana added a plan 💕")
    expect(planMessage({ author: "Ana", plan: { ...dinner, is_task: true }, language: "es" }).title).toBe(
      "Ana agregó una tarea 💕",
    )
  })

  it("dice cuándo solo si se sabe", () => {
    const body = (plan: Partial<typeof dinner>) =>
      planMessage({ author: "Ana", plan: { ...dinner, ...plan }, language: "es" }).body
    expect(body({ all_day: true })).toBe("Cena · Todo el día")
    expect(body({ time: null as never })).toBe("Cena")
  })

  it("sin nombre todavía se entiende", () => {
    expect(planMessage({ author: " ", plan: dinner, language: "es" }).title).toBe("Tu pareja agregó un plan 💕")
    expect(planMessage({ author: "", plan: dinner, language: "en" }).title).toBe("Your partner added a plan 💕")
  })
})
