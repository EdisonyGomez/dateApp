import { Plus } from "lucide-react"
import { useLanguage, useTexts } from "@/hooks/useLanguage"
import type { DayCell } from "@/lib/calendar/board"
import { holidayTexts } from "@/lib/calendar/texts"
import { daysBetween, formatKey } from "@/lib/date"
import { Flag } from "./Flag"
import { PlanCard, type PlanActions } from "./PlanCard"
import { calendarTexts } from "./texts"

interface Props extends PlanActions {
  cell: DayCell
  today: string
  onAdd(): void
}

/** Lo que hay en el día elegido del tablero. */
export function DayPanel({ cell, today, onAdd, ...actions }: Props) {
  const t = useTexts(calendarTexts)
  const holidayNames = useTexts(holidayTexts)
  const language = useLanguage()
  const { key, occurrences, holidays } = cell

  return (
    <section className="cal-day" aria-labelledby="cal-day-title">
      <header aria-live="polite">
        <h2 id="cal-day-title">{formatKey(key, { weekday: "long", day: "numeric", month: "long" }, language)}</h2>
        <p>{t.countdown(daysBetween(today, key))}</p>
      </header>
      {holidays.map(({ id, country }) => (
        <div key={id + country} className="cal-holiday">
          <Flag country={country} />
          <div>
            <strong>{holidayNames[id][0]}</strong>
            <p>{holidayNames[id][1]}</p>
            <p>{t.holidayOf[country]}</p>
          </div>
        </div>
      ))}
      {occurrences.map((occurrence) => (
        <PlanCard key={occurrence.plan.id} occurrence={occurrence} {...actions} />
      ))}
      {occurrences.length === 0 && <p className="cal-day-empty">{t.nothingThatDay}</p>}
      <button type="button" className="diary-quiet" onClick={onAdd}>
        <Plus />
        {t.addThisDay}
      </button>
    </section>
  )
}
