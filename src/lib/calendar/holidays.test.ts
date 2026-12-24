import { describe, expect, it } from "vitest"
import { holidaysForYear } from "./holidays"
import { holidayTexts } from "./texts"

const on = (dateKey: string) =>
  holidaysForYear(2026)
    .filter((holiday) => holiday.dateKey === dateKey)
    .map(({ id, country }) => `${country} ${holidayTexts.es[id][0]} / ${holidayTexts.en[id][0]}`)

describe("festivos de 2026", () => {
  it("los fijos caen en su día, en los dos países", () => {
    expect(on("2026-12-25")).toEqual(["CO Navidad / Christmas Day", "US Navidad / Christmas Day"])
    expect(on("2026-07-20")).toEqual(["CO Día de la Independencia / Independence Day"])
  })

  it("los de Semana Santa siguen a la Pascua (5 de abril)", () => {
    expect(on("2026-04-03")).toEqual(["CO Viernes Santo / Good Friday"])
  })

  it("en Colombia los de la Ley Emiliani se corren al lunes", () => {
    expect(on("2026-01-06")).toEqual([])
    expect(on("2026-01-12")).toEqual(["CO Día de los Reyes Magos / Epiphany"])
  })

  it("el 12 de octubre se llama distinto en cada país", () => {
    expect(on("2026-10-12")).toEqual([
      "CO Día de la Diversidad Étnica y Cultural / Ethnic and Cultural Diversity Day",
      "US Día de Colón / Columbus Day",
    ])
  })
})
