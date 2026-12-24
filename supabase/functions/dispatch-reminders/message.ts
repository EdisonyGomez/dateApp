/** Texto del recordatorio. Sin dependencias, para poder probarlo fuera de Deno. */

import type { Language } from "../_shared/language.ts"

export interface DuePlan {
  id: string
  title: string
  is_task: boolean
  all_day: boolean
  time: string | null
}

const WORDS = {
  es: { task: "Es hora de tu tarea", reminder: "Recordatorio", done: "✓ Hecha" },
  en: { task: "Time for your task", reminder: "Reminder", done: "✓ Done" },
}

export function reminderMessage(plan: DuePlan, date: string, language: Language) {
  const words = WORDS[language]
  const time = plan.all_day ? null : plan.time
  return {
    title: `⏰ ${plan.title}`,
    body: plan.is_task ? words.task : time ? `${words.reminder} · ${time}` : words.reminder,
    tag: `rem-${plan.id}-${date}`,
    url: "/",
    actions: plan.is_task ? [{ action: "complete", title: words.done }] : [],
    data: { plan_id: plan.id, date, is_task: plan.is_task },
  }
}
