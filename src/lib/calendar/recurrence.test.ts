import { describe, expect, it } from "vitest"
import { defaultRecurrence, describeRecurrence, type RecurrenceConfig } from "./recurrence"

const FRIDAY = "2026-12-25"
const SATURDAY = "2026-12-26"
const config = (change: Partial<RecurrenceConfig>): RecurrenceConfig => ({ ...defaultRecurrence(), ...change })

describe("cómo se cuenta una repetición", () => {
  it("las más comunes, en los dos idiomas", () => {
    expect(describeRecurrence(config({ preset: "none" }), FRIDAY, "es")).toBe("No se repite")
    expect(describeRecurrence(config({ preset: "daily" }), FRIDAY, "es")).toBe("Todos los días")
    expect(describeRecurrence(config({ preset: "weekdays" }), FRIDAY, "es")).toBe("De lunes a viernes")
    expect(describeRecurrence(config({ preset: "none" }), FRIDAY, "en")).toBe("Doesn’t repeat")
    expect(describeRecurrence(config({ preset: "daily" }), FRIDAY, "en")).toBe("Every day")
  })

  it("la semanal nombra el día en que empieza", () => {
    expect(describeRecurrence(config({ preset: "weekly" }), FRIDAY, "es")).toBe("Todos los viernes")
    expect(describeRecurrence(config({ preset: "weekly" }), SATURDAY, "es")).toBe("Todos los sábados")
    expect(describeRecurrence(config({ preset: "weekly" }), SATURDAY, "en")).toBe("Every Saturday")
  })

  it("la personalizada cuenta cada cuánto, qué días y hasta cuándo", () => {
    const twoWeeks = config({
      preset: "custom",
      interval: 2,
      unit: "week",
      weekdays: [3, 1],
      end: { mode: "after", date: "", count: 5 },
    })
    expect(describeRecurrence(twoWeeks, FRIDAY, "es")).toBe("Cada 2 semanas (lun, mié), 5 veces")
    expect(describeRecurrence(twoWeeks, FRIDAY, "en")).toBe("Every 2 weeks (Mon, Wed), 5 times")

    const monthly = config({
      preset: "custom",
      interval: 1,
      unit: "month",
      end: { mode: "onDate", date: "2027-03-08", count: 1 },
    })
    expect(describeRecurrence(monthly, FRIDAY, "es")).toBe("Cada mes, hasta el 8 de marzo de 2027")
    expect(describeRecurrence(monthly, FRIDAY, "en")).toBe("Every month, until March 8, 2027")
  })
})
