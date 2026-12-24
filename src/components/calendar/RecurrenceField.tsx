import type React from "react"
import { Repeat } from "lucide-react"
import { AnimatePresence, motion } from "framer-motion"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cn } from "@/lib/utils"
import {
  describeRecurrence,
  type RecurrenceConfig,
  type RecurrencePreset,
  type RecurrenceUnit,
} from "@/lib/calendar/recurrence"
import { useLanguage, useTexts } from "@/hooks/useLanguage"
import { recurrenceWords } from "@/lib/calendar/texts"
import { weekdayNames } from "@/lib/date"
import { calendarTexts } from "./texts"

interface RecurrenceFieldProps {
  startKey: string
  value: RecurrenceConfig
  onChange: (config: RecurrenceConfig) => void
}

const PRESETS: RecurrencePreset[] = ["none", "daily", "weekly", "monthly", "yearly", "weekdays", "custom"]

const UNITS: RecurrenceUnit[] = ["day", "week", "month", "year"]

/**
 * Selector de recurrencia estilo Google: presets + panel "Personalizar"
 * con intervalo, días de la semana y condición de fin.
 */
export const RecurrenceField: React.FC<RecurrenceFieldProps> = ({
  startKey,
  value,
  onChange,
}) => {
  const t = useTexts(calendarTexts)
  const words = useTexts(recurrenceWords)
  const language = useLanguage()
  const letters = weekdayNames(language, "narrow")
  const days = weekdayNames(language, "long")
  const presets: Record<RecurrencePreset, string> = {
    none: words.never,
    daily: words.daily,
    weekly: t.repeatWeekly,
    monthly: words.monthly,
    yearly: words.yearly,
    weekdays: words.weekdays,
    custom: t.repeatCustom,
  }

  const set = (patch: Partial<RecurrenceConfig>) => onChange({ ...value, ...patch })
  const setEnd = (patch: Partial<RecurrenceConfig["end"]>) =>
    onChange({ ...value, end: { ...value.end, ...patch } })

  const toggleWeekday = (d: number) => {
    const has = value.weekdays.includes(d)
    set({
      weekdays: has ? value.weekdays.filter((w) => w !== d) : [...value.weekdays, d],
    })
  }

  return (
    <div className="space-y-3">
      <label className="flex items-center gap-1.5 text-sm font-semibold text-gray-700">
        <Repeat className="h-4 w-4 text-rose-500" />
        {t.repeat}
      </label>

      <Select
        value={value.preset}
        onValueChange={(v: RecurrencePreset) => set({ preset: v })}
      >
        <SelectTrigger className="w-full rounded-xl border-pink-200 bg-white/70">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {PRESETS.map((p) => (
            <SelectItem key={p} value={p}>
              {presets[p]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <AnimatePresence initial={false}>
        {value.preset === "custom" && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="space-y-4 rounded-2xl border border-pink-200 bg-gradient-to-br from-rose-50/80 to-fuchsia-50/60 p-4">
              {/* Repetir cada N unidad */}
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-600">{t.repeatEvery}</span>
                <Input
                  type="number"
                  min={1}
                  value={value.interval}
                  onChange={(e) => set({ interval: Math.max(1, Number(e.target.value) || 1) })}
                  className="h-9 w-16 rounded-lg border-pink-200 text-center"
                />
                <Select
                  value={value.unit}
                  onValueChange={(v: RecurrenceUnit) => set({ unit: v })}
                >
                  <SelectTrigger className="h-9 w-32 rounded-lg border-pink-200 bg-white/70">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {UNITS.map((u) => (
                      <SelectItem key={u} value={u}>
                        {t.units[u]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Días de la semana (solo unit=week) */}
              <AnimatePresence initial={false}>
                {value.unit === "week" && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                  >
                    <p className="mb-1.5 text-sm text-gray-600">{t.repeatOn}</p>
                    <div className="flex gap-1.5">
                      {letters.map((letter, d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => toggleWeekday(d)}
                          aria-pressed={value.weekdays.includes(d)}
                          aria-label={days[d]}
                          className={cn(
                            "grid h-8 w-8 place-items-center rounded-full text-xs font-semibold transition",
                            value.weekdays.includes(d)
                              ? "bg-rose-500 text-white shadow"
                              : "bg-white text-gray-500 hover:bg-rose-100",
                          )}
                        >
                          {letter.toUpperCase()}
                        </button>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* End condition */}
              <div>
                <p className="mb-1.5 text-sm text-gray-600">{t.ends}</p>
                <div className="space-y-2">
                  {(["never", "onDate", "after"] as const).map((mode) => (
                    <label key={mode} className="flex items-center gap-2 text-sm">
                      <input
                        type="radio"
                        name="rec-end"
                        checked={value.end.mode === mode}
                        onChange={() => setEnd({ mode })}
                        className="accent-rose-500"
                      />
                      {mode === "never" && <span>{t.endsNever}</span>}
                      {mode === "onDate" && (
                        <span className="flex items-center gap-2">
                          {t.endsOn}
                          <Input
                            type="date"
                            value={value.end.date}
                            min={startKey}
                            onChange={(e) => setEnd({ mode: "onDate", date: e.target.value })}
                            className="h-8 w-40 rounded-lg border-pink-200"
                          />
                        </span>
                      )}
                      {mode === "after" && (
                        <span className="flex items-center gap-2">
                          {t.endsAfter}
                          <Input
                            type="number"
                            min={1}
                            value={value.end.count}
                            onChange={(e) =>
                              setEnd({ mode: "after", count: Math.max(1, Number(e.target.value) || 1) })
                            }
                            className="h-8 w-16 rounded-lg border-pink-200 text-center"
                          />
                          {t.endsTimes}
                        </span>
                      )}
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {value.preset !== "none" && (
        <p className="text-xs text-rose-500">🔁 {describeRecurrence(value, startKey, language)}</p>
      )}
    </div>
  )
}
