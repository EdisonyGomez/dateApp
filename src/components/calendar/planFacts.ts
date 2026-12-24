/** Cómo se cuenta cuándo es un plan y para quién. */

import type { Plan } from "@/hooks/useSharedPlans"
import type { Occurrence } from "@/lib/calendar/recurrence"
import { formatKey, formatRange, toDateKey } from "@/lib/date"
import type { Language } from "@/lib/i18n"

export const hoursOf = ({ all_day, time, end_time }: Plan, t: { allDay: string; noTime: string }) =>
  all_day ? t.allDay : time ? `${time}${end_time ? ` – ${end_time}` : ""}` : t.noTime

/** El día de la ocurrencia, o de cuándo a cuándo va el plan. */
export const daysOf = ({ plan, dateKey, recurring }: Occurrence, language: Language) => {
  const last = toDateKey(plan.end_date ?? plan.date)
  return !recurring && last !== toDateKey(plan.date)
    ? formatRange(toDateKey(plan.date), last, language)
    : formatKey(dateKey, { weekday: "short", day: "numeric", month: "short" }, language)
}

export const whoseIs = ({ plan_type, created_by_name }: Plan, t: { onlyFor(name: string): string; forBoth: string }) =>
  plan_type === "individual" ? t.onlyFor(created_by_name) : t.forBoth
