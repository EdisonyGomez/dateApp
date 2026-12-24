/** El mes como un tablero en relieve: qué días suben, cuánto, de qué color y cuáles se pegan. */

import { addDays, keyFromDate } from "@/lib/date"
import type { Holiday } from "./holidays"
import type { Occurrence } from "./recurrence"

export interface DayCell {
  /** YYYY-MM-DD */
  key: string
  day: number
  /** 0 = domingo */
  weekday: number
  today: boolean
  past: boolean
  occurrences: Occurrence[]
  holidays: Holiday[]
  /** el plan que le da el color y la figura */
  lead: Occurrence | null
  /** cuántos pisos sube; 0 es plano */
  level: number
  /** todo lo del día eran tareas y ya están hechas */
  done: boolean
  /** aquí va la figura: donde empieza el plan, o donde sigue tras cortarse la semana */
  opens: boolean
  /** es un solo bloque con el día siguiente */
  joins: boolean
}

export interface Board {
  /** casillas vacías antes del día 1 y después del último */
  before: number
  days: DayCell[]
  after: number
}

interface BoardProps {
  year: number
  /** 0 = enero */
  month: number
  today: string
  occurrences: Map<string, Occurrence[]>
  holidays: Map<string, Holiday[]>
  isDone(occurrence: Occurrence): boolean
}

const MAX_LEVEL = 4

const isLong = ({ plan, recurring }: Occurrence) => !recurring && !!plan.end_date && plan.end_date !== plan.date

export function boardOf({ year, month, today, occurrences, holidays, isDone }: BoardProps): Board {
  const before = new Date(year, month, 1).getDay()
  const length = new Date(year, month + 1, 0).getDate()

  const isTicked = (occurrence: Occurrence) => occurrence.plan.is_task && isDone(occurrence)
  /** lo pendiente antes que lo hecho; un viaje antes que un plan suelto, y ese antes que la rutina */
  const weight = (occurrence: Occurrence) =>
    (isTicked(occurrence) ? 10 : 0) + (isLong(occurrence) ? 0 : occurrence.recurring ? 2 : 1)

  const days = Array.from({ length }, (_, i): DayCell => {
    const key = keyFromDate(new Date(year, month, i + 1))
    const planned = occurrences.get(key) ?? []
    return {
      key,
      day: i + 1,
      weekday: (before + i) % 7,
      today: key === today,
      past: key < today,
      occurrences: planned,
      holidays: holidays.get(key) ?? [],
      lead: planned.length ? planned.reduce((best, next) => (weight(next) < weight(best) ? next : best)) : null,
      level: Math.min(planned.length, MAX_LEVEL),
      done: planned.length > 0 && planned.every(isTicked),
      opens: planned.length > 0,
      joins: false,
    }
  })
  for (const [i, cell] of days.entries()) {
    const next = days[i + 1]
    if (!cell.lead || !next?.lead || next.weekday === 0) continue
    if (!isLong(cell.lead) || cell.lead.plan.id !== next.lead.plan.id) continue
    cell.joins = true
    next.opens = false
  }
  return { before, days, after: (7 - ((before + length) % 7)) % 7 }
}

/** A qué día lleva una tecla, o null si no es de moverse. */
export function dayToward(key: string, pressed: string): string | null {
  const [year, month, day] = key.split("-").map(Number)
  const weekday = new Date(year, month - 1, day).getDay()
  const inMonth = (offset: number) => {
    const length = new Date(year, month + offset, 0).getDate()
    return keyFromDate(new Date(year, month - 1 + offset, Math.min(day, length)))
  }
  switch (pressed) {
    case "ArrowLeft":
      return addDays(key, -1)
    case "ArrowRight":
      return addDays(key, 1)
    case "ArrowUp":
      return addDays(key, -7)
    case "ArrowDown":
      return addDays(key, 7)
    case "Home":
      return addDays(key, -weekday)
    case "End":
      return addDays(key, 6 - weekday)
    case "PageUp":
      return inMonth(-1)
    case "PageDown":
      return inMonth(1)
    default:
      return null
  }
}
