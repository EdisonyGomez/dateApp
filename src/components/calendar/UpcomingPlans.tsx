import { useMemo } from "react"
import { useLanguage, useTexts } from "@/hooks/useLanguage"
import type { Occurrence } from "@/lib/calendar/recurrence"
import { addDays, formatKey } from "@/lib/date"
import type { Language } from "@/lib/i18n"
import { PlanCard, type PlanActions } from "./PlanCard"
import { calendarTexts } from "./texts"

/** Hoy, mañana, esta semana y luego mes por mes. */
const groupUpcoming = (occurrences: Occurrence[], today: string, language: Language) => {
  const t = calendarTexts[language]
  const labelOf = (key: string) => {
    if (key === today) return t.today
    if (key === addDays(today, 1)) return t.tomorrow
    if (key <= addDays(today, 7)) return t.thisWeek
    return formatKey(key, { month: "long", year: "numeric" }, language)
  }
  const groups = new Map<string, Occurrence[]>()
  for (const occurrence of occurrences) {
    const label = labelOf(occurrence.dateKey)
    groups.set(label, [...(groups.get(label) ?? []), occurrence])
  }
  return [...groups]
}

interface Props extends PlanActions {
  occurrences: Occurrence[]
  today: string
}

export function UpcomingPlans({ occurrences, today, ...actions }: Props) {
  const t = useTexts(calendarTexts)
  const language = useLanguage()
  const groups = useMemo(() => groupUpcoming(occurrences, today, language), [occurrences, today, language])

  return (
    <section className="cal-upcoming" aria-labelledby="cal-upcoming-title">
      <h2 id="cal-upcoming-title">{t.upcoming}</h2>
      {groups.length === 0 && <p>{t.nothingUpcoming}</p>}
      {groups.map(([label, items]) => (
        <section key={label}>
          <h3>{label}</h3>
          <div className="cal-cards">
            {items.map((occurrence) => (
              <PlanCard key={`${occurrence.plan.id}-${occurrence.dateKey}`} occurrence={occurrence} dated {...actions} />
            ))}
          </div>
        </section>
      ))}
    </section>
  )
}
