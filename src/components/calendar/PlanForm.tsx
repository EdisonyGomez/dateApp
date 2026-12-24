import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from "react"
import { useTexts } from "@/hooks/useLanguage"
import type { NewPlanInput, Plan } from "@/hooks/useSharedPlans"
import { CATEGORIES, categoryOf, DEFAULT_CATEGORY_ID } from "@/lib/calendar/eventCategory"
import { configToRRule, defaultRecurrence, rruleToConfig } from "@/lib/calendar/recurrence"
import { categoryNames } from "@/lib/calendar/texts"
import { toDateKey, todayKey } from "@/lib/date"
import { CategoryFigure } from "./CategoryFigure"
import { RecurrenceField } from "./RecurrenceField"
import { calendarTexts } from "./texts"

interface Props {
  onSubmit(input: NewPlanInput): Promise<boolean>
  onCancel(): void
  /** si viene, se está editando */
  initial: Plan | null
  /** el día y la hora que se tocaron en el calendario */
  prefill: { date?: string; time?: string } | null
}

/** minutos antes; null = sin recordatorio */
const REMINDERS = [null, 0, 10, 30, 60, 1440]
const reminderValue = (minutes: number | null) => (minutes === null ? "none" : String(minutes))

const fieldsOf = (plan: Plan | null, prefill: Props["prefill"]) => ({
  title: plan?.title ?? "",
  description: plan?.description ?? "",
  date: toDateKey(plan?.date) || prefill?.date || todayKey(),
  end_date: toDateKey(plan?.end_date),
  time: plan?.time ?? prefill?.time ?? "",
  end_time: plan?.end_time ?? "",
  location: plan?.location ?? "",
  is_task: plan?.is_task ?? false,
  all_day: plan?.all_day ?? false,
  // al crear avisa a la hora del evento; quien lo escribe elige otra cosa si quiere
  reminder: plan ? reminderValue(plan.reminder_minutes) : "0",
  category: plan?.category ?? DEFAULT_CATEGORY_ID,
  plan_type: plan?.plan_type ?? ("individual" as Plan["plan_type"]),
})

export function PlanForm({ onSubmit, onCancel, initial, prefill }: Props) {
  const t = useTexts(calendarTexts)
  const categories = useTexts(categoryNames)
  const [form, setForm] = useState(() => fieldsOf(initial, prefill))
  const [recur, setRecur] = useState(() => (initial ? rruleToConfig(initial.rrule) : defaultRecurrence()))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<"title" | "end" | null>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const title = useRef<HTMLInputElement>(null)
  const end = useRef<HTMLInputElement>(null)

  useEffect(() => heading.current!.focus({ preventScroll: true }), [])

  const set = (change: Partial<typeof form>) => {
    setForm((before) => ({ ...before, ...change }))
    setError(null)
  }
  const repeating = recur.preset !== "none"

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (!form.title.trim() || !form.date) {
      setError("title")
      return title.current!.focus()
    }
    if (!repeating && form.end_date && form.end_date < form.date) {
      setError("end")
      return end.current!.focus()
    }
    const time = form.all_day ? null : form.time || null
    const category = categoryOf(form.category)
    setSaving(true)
    await onSubmit({
      title: form.title.trim(),
      description: form.description.trim(),
      date: form.date,
      end_date: repeating ? null : form.end_date || null,
      time,
      end_time: form.all_day ? null : form.end_time || null,
      all_day: form.all_day,
      location: form.location.trim(),
      is_task: form.is_task,
      reminder_minutes: form.reminder === "none" ? null : Number(form.reminder),
      rrule: configToRRule(recur, form.date, time),
      color: category.color,
      category: category.id,
      plan_type: form.plan_type,
    })
    setSaving(false)
  }

  return (
    <form className="cal-form" noValidate onSubmit={(event) => void submit(event)}>
      <h1 ref={heading} tabIndex={-1}>
        {initial ? (form.is_task ? t.editTask : t.editPlan) : form.is_task ? t.newTask : t.newPlan}
      </h1>

      <div className="diary-switch cal-fill" role="group" aria-label={`${t.event} / ${t.task}`}>
        <button type="button" aria-pressed={!form.is_task} onClick={() => set({ is_task: false })}>
          {t.event}
        </button>
        <button type="button" aria-pressed={form.is_task} onClick={() => set({ is_task: true })}>
          {t.task}
        </button>
      </div>

      <div>
        <Field label={t.titleLabel}>
          <input
            ref={title}
            className="diary-field"
            value={form.title}
            placeholder={form.is_task ? t.taskTitle : t.planTitle}
            aria-invalid={error === "title" || undefined}
            aria-describedby={error === "title" ? "title-error" : undefined}
            onChange={({ target }) => set({ title: target.value })}
          />
        </Field>
        {error === "title" && (
          <p id="title-error" className="diary-error" role="alert">
            {t.missing}
          </p>
        )}
      </div>

      <fieldset>
        <legend className="diary-label">{t.category}</legend>
        <div className="cal-categories">
          {CATEGORIES.map(({ id, color }) => (
            <button
              key={id}
              type="button"
              aria-pressed={form.category === id}
              style={{ "--c": color } as CSSProperties}
              onClick={() => set({ category: id })}
            >
              <CategoryFigure category={id} />
              {categories[id]}
            </button>
          ))}
        </div>
      </fieldset>

      <label className="cal-toggle">
        {t.allDay}
        <input type="checkbox" role="switch" checked={form.all_day} onChange={({ target }) => set({ all_day: target.checked })} />
      </label>

      <div className="cal-pairs">
        <Field label={t.start}>
          <input className="diary-field" type="date" required value={form.date} onChange={({ target }) => set({ date: target.value })} />
        </Field>
        {!form.all_day && (
          <Field label={t.time}>
            <input className="diary-field" type="time" value={form.time} onChange={({ target }) => set({ time: target.value })} />
          </Field>
        )}
        {!repeating && (
          <Field label={t.end}>
            <input
              ref={end}
              className="diary-field"
              type="date"
              min={form.date}
              value={form.end_date}
              aria-invalid={error === "end" || undefined}
              aria-describedby={error === "end" ? "end-error" : undefined}
              onChange={({ target }) => set({ end_date: target.value })}
            />
          </Field>
        )}
        {!form.all_day && (
          <Field label={t.endTime}>
            <input className="diary-field" type="time" value={form.end_time} onChange={({ target }) => set({ end_time: target.value })} />
          </Field>
        )}
      </div>
      {error === "end" && (
        <p id="end-error" className="diary-error" role="alert">
          {t.endBeforeStart}
        </p>
      )}

      <RecurrenceField startKey={form.date} value={recur} onChange={setRecur} />

      <Field label={t.reminderLabel}>
        <select className="diary-field" value={form.reminder} onChange={({ target }) => set({ reminder: target.value })}>
          {REMINDERS.map((minutes) => (
            <option key={reminderValue(minutes)} value={reminderValue(minutes)}>
              {t.reminder(minutes)}
            </option>
          ))}
        </select>
      </Field>

      <Field label={t.location}>
        <input
          className="diary-field"
          value={form.location}
          placeholder={t.locationExample}
          onChange={({ target }) => set({ location: target.value })}
        />
      </Field>
      <Field label={t.description}>
        <textarea
          className="diary-field"
          rows={3}
          value={form.description}
          placeholder={t.descriptionHint}
          onChange={({ target }) => set({ description: target.value })}
        />
      </Field>

      <div>
        <span className="diary-label" id="plan-who">
          {t.who}
        </span>
        <div className="diary-switch cal-fill" role="group" aria-labelledby="plan-who">
          <button type="button" aria-pressed={form.plan_type === "individual"} onClick={() => set({ plan_type: "individual" })}>
            {t.justMe}
          </button>
          <button type="button" aria-pressed={form.plan_type === "together"} onClick={() => set({ plan_type: "together" })}>
            {t.together}
          </button>
        </div>
      </div>

      <div className="diary-actions">
        <button type="submit" className="diary-main" disabled={saving}>
          {saving ? t.saving : initial ? t.saveChanges : form.is_task ? t.saveTask : t.savePlan}
        </button>
        <button type="button" className="diary-quiet" onClick={onCancel}>
          {t.cancel}
        </button>
      </div>
    </form>
  )
}

const Field = ({ label, children }: { label: string; children: ReactNode }) => (
  <label>
    <span className="diary-label">{label}</span>
    {children}
  </label>
)
