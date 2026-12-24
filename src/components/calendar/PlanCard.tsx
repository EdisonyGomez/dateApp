import { Bell, CalendarRange, Check, Clock, MapPin, Repeat, User, Users } from "lucide-react"
import type { CSSProperties } from "react"
import { useLanguage, useTexts } from "@/hooks/useLanguage"
import { categoryOf } from "@/lib/calendar/eventCategory"
import type { Occurrence } from "@/lib/calendar/recurrence"
import { CategoryFigure } from "./CategoryFigure"
import { daysOf, hoursOf, whoseIs } from "./planFacts"
import { calendarTexts } from "./texts"

/** Lo que las tarjetas necesitan saber y pueden pedir. */
export interface PlanActions {
  isDone(occurrence: Occurrence): boolean
  onToggle(occurrence: Occurrence): void
  onOpen(occurrence: Occurrence): void
}

interface Props extends PlanActions {
  occurrence: Occurrence
  /** falso donde la fecha ya está en el título */
  dated?: boolean
}

export function PlanCard({ occurrence, dated = false, isDone, onToggle, onOpen }: Props) {
  const t = useTexts(calendarTexts)
  const language = useLanguage()
  const { plan } = occurrence
  const done = plan.is_task && isDone(occurrence)

  return (
    <article className="plan" data-done={done || undefined} style={{ "--c": categoryOf(plan.category).color } as CSSProperties}>
      <button type="button" className="plan-open" onClick={() => onOpen(occurrence)}>
        <span className="plan-figure">
          <CategoryFigure category={plan.category} />
        </span>
        <span className="plan-text">
          <strong>{plan.title}</strong>
          <span className="plan-facts">
            {dated && (
              <span>
                <CalendarRange />
                {daysOf(occurrence, language)}
              </span>
            )}
            <span>
              <Clock />
              {hoursOf(plan, t)}
            </span>
            {plan.location && (
              <span>
                <MapPin />
                {plan.location}
              </span>
            )}
            {occurrence.recurring && (
              <span>
                <Repeat />
                {t.repeats}
              </span>
            )}
            {plan.reminder_minutes !== null && (
              <span>
                <Bell />
                {t.reminder(plan.reminder_minutes)}
              </span>
            )}
            <span>
              {plan.plan_type === "individual" ? <User /> : <Users />}
              {whoseIs(plan, t)}
            </span>
          </span>
        </span>
      </button>
      {plan.is_task && (
        <button
          type="button"
          className="plan-check"
          role="checkbox"
          aria-checked={done}
          aria-label={`${t.completeTask}: ${plan.title}`}
          onClick={() => onToggle(occurrence)}
        >
          <span>
            <Check strokeWidth={3.5} />
          </span>
        </button>
      )}
    </article>
  )
}
