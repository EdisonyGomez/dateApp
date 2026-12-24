/** Texto del aviso. Sin dependencias, para poder probarlo fuera de Deno. */

import type { Language } from "../_shared/language.ts"

export interface NewPlan {
  id: string
  title: string
  is_task: boolean
  all_day: boolean
  time: string | null
}

const WORDS = {
  es: { partner: "Tu pareja", task: "agregó una tarea", plan: "agregó un plan", allDay: "Todo el día" },
  en: { partner: "Your partner", task: "added a task", plan: "added a plan", allDay: "All day" },
}

export function planMessage({ author, plan, language }: { author: string; plan: NewPlan; language: Language }) {
  const words = WORDS[language]
  const when = plan.all_day ? words.allDay : plan.time
  return {
    title: `${author.trim() || words.partner} ${plan.is_task ? words.task : words.plan} 💕`,
    body: when ? `${plan.title} · ${when}` : plan.title,
    url: "/",
    tag: `plan-${plan.id}`,
  }
}
