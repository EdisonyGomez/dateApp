import type React from "react"
import { useState } from "react"
import { motion } from "framer-motion"
import {
  CalendarDays,
  Clock,
  Bell,
  MapPin,
  Users,
  User,
  ListTodo,
  CalendarHeart,
  Save,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { todayKey, toDateKey } from "@/lib/date"
import { configToRRule, defaultRecurrence, rruleToConfig } from "@/lib/calendar/recurrence"
import { RecurrenceField } from "./RecurrenceField"
import type { NewPlanInput, Plan } from "@/hooks/useSharedPlans"
import { CATEGORIES, categoryOf, DEFAULT_CATEGORY_ID } from "@/lib/calendar/eventCategory"
import { useTexts } from "@/hooks/useLanguage"
import { categoryNames } from "@/lib/calendar/texts"
import { calendarTexts } from "./texts"

interface PlanFormProps {
  onSubmit: (input: NewPlanInput) => Promise<boolean>
  onCancel: () => void
  /** si viene, el formulario está en modo edición */
  initial?: Plan | null
  /** valores por defecto al crear (p. ej. al tocar un slot de hora) */
  prefill?: { date?: string; time?: string } | null
}

/** minutos antes; null = sin recordatorio */
const REMINDERS = [null, 0, 10, 30, 60, 1440]
const reminderValue = (minutes: number | null) => (minutes === null ? "none" : String(minutes))

/** Control segmentado tipo pill (Evento/Tarea, Individual/Juntos). */
function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string; icon?: React.ReactNode }[]
  value: T
  onChange: (v: T) => void
}) {
  return (
    <div className="grid grid-flow-col rounded-2xl bg-pink-100/60 p-1">
      {options.map((o) => {
        const active = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            onClick={() => onChange(o.value)}
            className="relative flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold transition-colors"
          >
            {active && (
              <motion.span
                layoutId="segmented-active"
                className="absolute inset-0 rounded-xl bg-white shadow-sm"
                transition={{ type: "spring", stiffness: 400, damping: 30 }}
              />
            )}
            <span className={cn("relative z-10 flex items-center gap-1.5", active ? "text-rose-600" : "text-gray-500")}>
              {o.icon}
              {o.label}
            </span>
          </button>
        )
      })}
    </div>
  )
}

export const PlanForm: React.FC<PlanFormProps> = ({ onSubmit, onCancel, initial, prefill }) => {
  const t = useTexts(calendarTexts)
  const categories = useTexts(categoryNames)
  const [form, setForm] = useState(() =>
    initial
      ? {
          title: initial.title,
          description: initial.description ?? "",
          date: toDateKey(initial.date) || todayKey(),
          end_date: initial.end_date ? toDateKey(initial.end_date) : "",
          time: initial.time ?? "",
          end_time: initial.end_time ?? "",
          location: initial.location ?? "",
          is_task: initial.is_task,
          all_day: initial.all_day,
          reminder: reminderValue(initial.reminder_minutes),
          category: initial.category,
          plan_type: initial.plan_type,
        }
      : {
          title: "",
          description: "",
          date: prefill?.date || todayKey(),
          end_date: "",
          time: prefill?.time || "",
          end_time: "",
          location: "",
          is_task: false,
          all_day: false,
          reminder: "0", // recordatorio ON por defecto; el usuario elige cuándo
          category: DEFAULT_CATEGORY_ID,
          plan_type: "individual" as "individual" | "together",
        },
  )
  const [recur, setRecur] = useState(() =>
    initial ? rruleToConfig(initial.rrule) : defaultRecurrence(),
  )
  const [saving, setSaving] = useState(false)
  const isEditing = !!initial

  const set = (patch: Partial<typeof form>) => setForm((p) => ({ ...p, ...patch }))
  const repeating = recur.preset !== "none"

  const handleSubmit = async () => {
    if (!form.title.trim() || !form.date) {
      toast.error(t.missing)
      return
    }
    if (!repeating && form.end_date && toDateKey(form.end_date) < toDateKey(form.date)) {
      toast.error(t.endBeforeStart)
      return
    }

    const time = form.all_day ? null : form.time || null
    const cat = categoryOf(form.category)
    const input: NewPlanInput = {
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
      color: cat.color,
      category: cat.id,
      plan_type: form.plan_type,
    }

    setSaving(true)
    const ok = await onSubmit(input)
    setSaving(false)
    if (!ok) return
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-5"
    >
      <div className="flex items-center justify-between">
        <h3 className="font-quick flex items-center gap-2 text-2xl font-bold text-gray-800">
          <CalendarHeart className="h-7 w-7 text-rose-500" />
          {isEditing
            ? form.is_task
              ? t.editTask
              : t.editPlan
            : form.is_task
              ? t.newTask
              : t.newPlan}
        </h3>
        <Button
          variant="ghost"
          onClick={onCancel}
          className="rounded-xl text-gray-500 hover:bg-pink-50"
        >
          {t.cancel}
        </Button>
      </div>

      {/* Event / Task */}
      <Segmented
        value={form.is_task ? "task" : "event"}
        onChange={(v) => set({ is_task: v === "task" })}
        options={[
          { value: "event", label: t.event, icon: <CalendarDays className="h-4 w-4" /> },
          { value: "task", label: t.task, icon: <ListTodo className="h-4 w-4" /> },
        ]}
      />

      <div className="space-y-5 rounded-3xl border border-pink-100 bg-white/60 p-4 shadow-sm backdrop-blur-sm sm:p-5">
        {/* Título */}
        <Input
          value={form.title}
          onChange={(e) => set({ title: e.target.value })}
          placeholder={form.is_task ? t.taskTitle : t.planTitle}
          className="rounded-xl border-pink-200 text-lg font-medium placeholder:font-normal focus-visible:ring-rose-400"
        />

        {/* All day */}
        <div className="flex items-center justify-between rounded-xl bg-pink-50/70 px-4 py-2.5">
          <span className="flex items-center gap-2 text-sm font-medium text-gray-600">
            <Clock className="h-4 w-4 text-rose-400" />
            {t.allDay}
          </span>
          <Switch checked={form.all_day} onCheckedChange={(v) => set({ all_day: v })} />
        </div>

        {/* Dates / times */}
        <div className="grid grid-cols-2 gap-3">
          <Field label={t.start}>
            <Input
              type="date"
              value={form.date}
              onChange={(e) => set({ date: e.target.value })}
              className="rounded-xl border-pink-200"
            />
          </Field>
          {!form.all_day && (
            <Field label={t.time}>
              <Input
                type="time"
                value={form.time}
                onChange={(e) => set({ time: e.target.value })}
                className="rounded-xl border-pink-200"
              />
            </Field>
          )}
          {!repeating && (
            <Field label={t.end}>
              <Input
                type="date"
                value={form.end_date}
                min={form.date}
                onChange={(e) => set({ end_date: e.target.value })}
                className="rounded-xl border-pink-200"
              />
            </Field>
          )}
          {!form.all_day && (
            <Field label={t.endTime}>
              <Input
                type="time"
                value={form.end_time}
                onChange={(e) => set({ end_time: e.target.value })}
                className="rounded-xl border-pink-200"
              />
            </Field>
          )}
        </div>

        {/* Recurrencia */}
        <RecurrenceField startKey={form.date} value={recur} onChange={setRecur} />

        {/* Recordatorio */}
        <Field
          label={
            <span className="flex items-center gap-1.5">
              <Bell className="h-4 w-4 text-amber-500" />
              {t.reminderLabel}
            </span>
          }
        >
          <Select value={form.reminder} onValueChange={(v) => set({ reminder: v })}>
            <SelectTrigger className="rounded-xl border-pink-200 bg-white/70">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {REMINDERS.map((minutes) => (
                <SelectItem key={reminderValue(minutes)} value={reminderValue(minutes)}>
                  {t.reminder(minutes)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        {/* Categoría */}
        <Field label={t.category}>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {CATEGORIES.map((c) => {
              const Icon = c.icon
              const active = form.category === c.id
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => set({ category: c.id })}
                  aria-pressed={active}
                  className={cn(
                    "flex items-center gap-1.5 rounded-xl border px-2 py-2 text-xs font-semibold transition min-[400px]:gap-2 min-[400px]:px-3 min-[400px]:text-sm",
                    active
                      ? "shadow-sm"
                      : "border-pink-100 bg-white/60 text-gray-500 hover:border-pink-200 hover:bg-pink-50/60",
                  )}
                  style={
                    active
                      ? { borderColor: c.color, backgroundColor: c.soft, color: c.color }
                      : undefined
                  }
                >
                  <span
                    className="grid h-6 w-6 shrink-0 place-items-center rounded-lg"
                    style={{ backgroundColor: active ? c.color : `${c.color}22`, color: active ? "#fff" : c.color }}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <span className="truncate">{categories[c.id]}</span>
                </button>
              )
            })}
          </div>
        </Field>

        {/* Ubicación */}
        <Field
          label={
            <span className="flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-rose-400" />
              {t.location}
            </span>
          }
        >
          <Input
            value={form.location}
            onChange={(e) => set({ location: e.target.value })}
            placeholder={t.locationExample}
            className="rounded-xl border-pink-200"
          />
        </Field>

        {/* Description */}
        <Field label={t.description}>
          <Textarea
            value={form.description}
            onChange={(e) => set({ description: e.target.value })}
            placeholder={t.descriptionHint}
            className="min-h-[70px] rounded-xl border-pink-200"
          />
        </Field>

        {/* Who */}
        <Field label={t.who}>
          <Segmented
            value={form.plan_type}
            onChange={(v) => set({ plan_type: v })}
            options={[
              { value: "individual", label: t.justMe, icon: <User className="h-4 w-4" /> },
              { value: "together", label: t.together, icon: <Users className="h-4 w-4" /> },
            ]}
          />
        </Field>
      </div>

      <Button
        onClick={handleSubmit}
        disabled={saving}
        className="font-quick w-full rounded-2xl bg-gradient-to-r from-rose-500 to-pink-500 py-6 text-base font-semibold shadow-lg transition-all hover:from-rose-600 hover:to-pink-600 hover:shadow-xl active:scale-[0.99]"
      >
        <Save className="mr-2 h-5 w-5" />
        {saving ? t.saving : isEditing ? t.saveChanges : form.is_task ? t.saveTask : t.savePlan}
      </Button>
    </motion.div>
  )
}

/** Campo con label, para no repetir markup. */
const Field: React.FC<{ label: React.ReactNode; children: React.ReactNode }> = ({
  label,
  children,
}) => (
  <div>
    <label className="mb-1.5 block text-sm font-semibold text-gray-700">{label}</label>
    {children}
  </div>
)
