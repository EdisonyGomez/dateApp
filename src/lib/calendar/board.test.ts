import { describe, expect, it } from "vitest"
import type { Plan } from "@/hooks/useSharedPlans"
import { boardOf, dayToward, type DayCell } from "./board"
import type { Holiday } from "./holidays"
import { occurrencesByDay } from "./recurrence"

const plan = (id: string, date: string, more: Partial<Plan> = {}): Plan => ({
  id,
  title: id,
  description: "",
  date,
  end_date: null,
  time: null,
  is_task: false,
  completed: false,
  reminder_minutes: null,
  rrule: null,
  all_day: true,
  end_time: null,
  color: null,
  category: "couple",
  created_by: "yo",
  plan_type: "together",
  created_at: "2026-01-01T00:00:00Z",
  ...more,
})

const board = (plans: Plan[], today = "2026-12-24", holidays = new Map<string, Holiday[]>()) =>
  boardOf({
    year: 2026,
    month: 11,
    today,
    holidays,
    occurrences: occurrencesByDay(plans, "2026-12-01", "2026-12-31"),
    isDone: ({ plan }) => plan.completed,
  })
const day = (cells: DayCell[], number: number) => cells.find((cell) => cell.day === number)!

describe("los días del tablero", () => {
  it("empiezan debajo de su día de la semana y llenan semanas completas", () => {
    // el 1 de diciembre de 2026 es martes
    const { before, days, after } = board([])
    expect(before).toBe(2)
    expect(days).toHaveLength(31)
    expect(days[0]).toMatchObject({ key: "2026-12-01", day: 1, weekday: 2 })
    expect((before + days.length + after) % 7).toBe(0)
    expect(after).toBeLessThan(7)
  })

  it("febrero de 2026 cabe justo en cuatro semanas", () => {
    const { before, days, after } = boardOf({
      year: 2026,
      month: 1,
      today: "2026-12-24",
      holidays: new Map(),
      occurrences: new Map(),
      isDone: () => false,
    })
    expect([before, days.length, after]).toEqual([0, 28, 0])
  })

  it("saben cuál es hoy y cuáles ya pasaron", () => {
    const { days } = board([])
    expect(days.filter(({ today }) => today).map(({ day }) => day)).toEqual([24])
    expect(day(days, 23).past).toBe(true)
    expect(day(days, 24).past).toBe(false)
  })

  it("llevan sus festivos", () => {
    const christmas: Holiday = { dateKey: "2026-12-25", id: "christmas", country: "CO", flag: "🇨🇴" }
    const { days } = board([], undefined, new Map([["2026-12-25", [christmas]]]))
    expect(day(days, 25).holidays).toEqual([christmas])
    expect(day(days, 24).holidays).toEqual([])
  })
})

describe("el relieve", () => {
  it("un día vacío es plano y uno con planes sube más mientras más tenga", () => {
    const { days } = board([plan("a", "2026-12-03"), plan("b", "2026-12-12"), plan("c", "2026-12-12")])
    expect(day(days, 5).level).toBe(0)
    expect(day(days, 3).level).toBe(1)
    expect(day(days, 12).level).toBe(2)
  })

  it("un día repleto no crece sin límite", () => {
    const { days } = board(Array.from({ length: 9 }, (_, i) => plan(`p${i}`, "2026-12-12")))
    expect(day(days, 12).level).toBe(4)
  })

  it("solo está cumplido cuando todo eran tareas y todas están hechas", () => {
    const done = { is_task: true, completed: true }
    const { days } = board([
      plan("a", "2026-12-09", done),
      plan("b", "2026-12-10", done),
      plan("c", "2026-12-10", { is_task: true }),
      plan("d", "2026-12-11", done),
      plan("cena", "2026-12-11"),
    ])
    expect(day(days, 9).done).toBe(true)
    expect(day(days, 10).done).toBe(false)
    expect(day(days, 11).done).toBe(false)
    expect(day(days, 5).done).toBe(false)
  })
})

describe("quién le da el color al día", () => {
  const weekly = { rrule: "DTSTART:20261202T000000Z\nRRULE:FREQ=WEEKLY", category: "sports" } as const

  it("un plan especial le gana a lo que se repite", () => {
    const { days } = board([plan("nadar", "2026-12-02", weekly), plan("cumple", "2026-12-09", { category: "birthday" })])
    expect(day(days, 2).lead?.plan.category).toBe("sports")
    expect(day(days, 9).lead?.plan.category).toBe("birthday")
  })

  it("lo pendiente le gana a la tarea que ya se hizo", () => {
    const { days } = board([
      plan("hecha", "2026-12-09", { is_task: true, completed: true, category: "work" }),
      plan("falta", "2026-12-09", { is_task: true, category: "study" }),
    ])
    expect(day(days, 9).lead?.plan.category).toBe("study")
  })
})

describe("un plan de varios días", () => {
  // del jueves 17 al martes 22: cruza de semana
  const trip = plan("viaje", "2026-12-17", { end_date: "2026-12-22", category: "trip" })
  const { days } = board([trip, plan("cena", "2026-12-18", { category: "couple" })])

  it("es un solo bloque largo que se corta al terminar la semana", () => {
    expect([17, 18, 19, 20, 21, 22].map((n) => day(days, n).joins)).toEqual([true, true, false, true, true, false])
  })

  it("lleva la figura una vez por semana", () => {
    expect([17, 18, 19, 20, 21, 22].map((n) => day(days, n).opens)).toEqual([true, false, false, true, false, false])
  })

  it("manda sobre los planes sueltos de esos días", () => {
    expect(day(days, 18).lead?.plan.id).toBe("viaje")
    expect(day(days, 18).level).toBe(2)
  })

  it("dos planes distintos seguidos no se pegan", () => {
    const { days } = board([plan("a", "2026-12-03"), plan("b", "2026-12-04")])
    expect(day(days, 3)).toMatchObject({ joins: false, opens: true })
    expect(day(days, 4)).toMatchObject({ opens: true })
  })

  it("algo que se repite todos los días tampoco: cada día es aparte", () => {
    const { days } = board([plan("agua", "2026-12-01", { rrule: "DTSTART:20261201T000000Z\nRRULE:FREQ=DAILY" })])
    expect(days.some(({ joins }) => joins)).toBe(false)
    expect(days.every(({ opens }) => opens)).toBe(true)
  })
})

describe("moverse con el teclado", () => {
  it.each([
    ["ArrowRight", "2026-12-25"],
    ["ArrowLeft", "2026-12-23"],
    ["ArrowDown", "2026-12-31"],
    ["ArrowUp", "2026-12-17"],
    ["Home", "2026-12-20"],
    ["End", "2026-12-26"],
    ["PageDown", "2027-01-24"],
    ["PageUp", "2026-11-24"],
  ])("%s", (key, expected) => {
    expect(dayToward("2026-12-24", key)).toBe(expected)
  })

  it("al cambiar de mes no se pasa del último día", () => {
    expect(dayToward("2026-01-31", "PageDown")).toBe("2026-02-28")
    expect(dayToward("2026-03-31", "PageUp")).toBe("2026-02-28")
  })

  it("las demás teclas no lo mueven", () => {
    expect(dayToward("2026-12-24", "a")).toBeNull()
  })
})
