import { useMemo } from "react"
import { useLanguage, useTexts } from "@/hooks/useLanguage"
import type { Occurrence } from "@/lib/calendar/recurrence"
import { formatKey } from "@/lib/date"
import { PlanCard, type PlanActions } from "./PlanCard"
import { calendarTexts } from "./texts"

interface Props extends PlanActions {
  occurrences: Occurrence[]
  today: string
}

/** Todo lo que viene, día por día. */
export function AgendaView({ occurrences, today, ...actions }: Props) {
  const t = useTexts(calendarTexts)
  const language = useLanguage()
  const days = useMemo(() => {
    const groups = new Map<string, Occurrence[]>()
    for (const occurrence of occurrences) groups.set(occurrence.dateKey, [...(groups.get(occurrence.dateKey) ?? []), occurrence])
    return [...groups]
  }, [occurrences])

  if (days.length === 0) return <p className="cal-nothing">{t.nothingAhead}</p>
  return (
    <ol className="cal-agenda">
      {days.map(([key, items]) => (
        <li key={key}>
          <h2 data-today={key === today || undefined}>
            <span className="cal-leaf" aria-hidden>
              <small>{formatKey(key, { month: "short" }, language).replace(".", "")}</small>
              {formatKey(key, { day: "numeric" }, language)}
              <small>{formatKey(key, { weekday: "short" }, language).replace(".", "")}</small>
            </span>
            <span className="sr-only">{formatKey(key, { weekday: "long", day: "numeric", month: "long" }, language)}</span>
          </h2>
          <div>
            {items.map((occurrence) => (
              <PlanCard key={occurrence.plan.id} occurrence={occurrence} {...actions} />
            ))}
          </div>
        </li>
      ))}
    </ol>
  )
}
