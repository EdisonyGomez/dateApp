import { Bell, CalendarRange, Check, Clock, MapPin, Pencil, Repeat, RotateCcw, Trash2, User, Users } from "lucide-react"
import type { CSSProperties } from "react"
import { useLanguage, useTexts } from "@/hooks/useLanguage"
import { categoryOf } from "@/lib/calendar/eventCategory"
import type { Occurrence } from "@/lib/calendar/recurrence"
import { categoryNames } from "@/lib/calendar/texts"
import { CategoryFigure } from "./CategoryFigure"
import { Dialog } from "./Dialog"
import { daysOf, hoursOf, whoseIs } from "./planFacts"
import { calendarTexts } from "./texts"

interface Props {
  occurrence: Occurrence
  done: boolean
  /** solo quien lo creó lo cambia o lo borra */
  isOwner: boolean
  onToggle(): void
  onEdit(): void
  onDelete(): void
  onClose(): void
}

export function PlanDetail({ occurrence, done, isOwner, onToggle, onEdit, onDelete, onClose }: Props) {
  const t = useTexts(calendarTexts)
  const categories = useTexts(categoryNames)
  const language = useLanguage()
  const { plan } = occurrence

  return (
    <Dialog labelledBy="plan-title" onClose={onClose}>
      <div className="plan-hero" style={{ "--c": categoryOf(plan.category).color } as CSSProperties}>
        <CategoryFigure category={plan.category} />
        <p>{categories[plan.category]}</p>
      </div>
      <h1 id="plan-title" data-done={done || undefined}>
        {plan.title}
      </h1>
      <ul className="plan-details">
        <li>
          <CalendarRange />
          {daysOf(occurrence, language)}
        </li>
        <li>
          <Clock />
          {hoursOf(plan, t)}
        </li>
        {plan.rrule && (
          <li>
            <Repeat />
            {t.repeats}
          </li>
        )}
        {plan.location && (
          <li>
            <MapPin />
            {plan.location}
          </li>
        )}
        {plan.reminder_minutes !== null && (
          <li>
            <Bell />
            {t.reminder(plan.reminder_minutes)}
          </li>
        )}
        <li>
          {plan.plan_type === "individual" ? <User /> : <Users />}
          {whoseIs(plan, t)}
        </li>
      </ul>
      {plan.description && <p className="plan-notes">{plan.description}</p>}
      <div className="diary-actions">
        {plan.is_task && (
          <button type="button" className={done ? "diary-quiet" : "diary-main"} onClick={onToggle}>
            {done ? <RotateCcw /> : <Check />}
            {done ? t.undo : t.markDone}
          </button>
        )}
        {isOwner && (
          <>
            <button type="button" className={plan.is_task ? "diary-quiet" : "diary-main"} onClick={onEdit}>
              <Pencil />
              {t.edit}
            </button>
            <button type="button" className="diary-quiet" onClick={onDelete}>
              <Trash2 />
              {t.remove}
            </button>
          </>
        )}
      </div>
    </Dialog>
  )
}
