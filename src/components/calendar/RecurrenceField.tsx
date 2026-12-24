import { useLanguage, useTexts } from "@/hooks/useLanguage"
import {
  describeRecurrence,
  type RecurrenceConfig,
  type RecurrencePreset,
  type RecurrenceUnit,
} from "@/lib/calendar/recurrence"
import { recurrenceWords } from "@/lib/calendar/texts"
import { weekdayNames } from "@/lib/date"
import { calendarTexts } from "./texts"

interface Props {
  startKey: string
  value: RecurrenceConfig
  onChange(config: RecurrenceConfig): void
}

const PRESETS: RecurrencePreset[] = ["none", "daily", "weekly", "monthly", "yearly", "weekdays", "custom"]
const UNITS: RecurrenceUnit[] = ["day", "week", "month", "year"]
const ENDS = ["never", "onDate", "after"] as const

const atLeastOne = (typed: string) => Math.max(1, Number(typed) || 1)

/** Cada cuánto se repite: lo de siempre, o personalizado con intervalo, días y final. */
export function RecurrenceField({ startKey, value, onChange }: Props) {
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

  const set = (change: Partial<RecurrenceConfig>) => onChange({ ...value, ...change })
  const setEnd = (change: Partial<RecurrenceConfig["end"]>) => set({ end: { ...value.end, ...change } })
  const toggleWeekday = (day: number) =>
    set({ weekdays: value.weekdays.includes(day) ? value.weekdays.filter((other) => other !== day) : [...value.weekdays, day] })

  return (
    <div>
      <label>
        <span className="diary-label">{t.repeat}</span>
        <select
          className="diary-field"
          value={value.preset}
          onChange={({ target }) => set({ preset: target.value as RecurrencePreset })}
        >
          {PRESETS.map((preset) => (
            <option key={preset} value={preset}>
              {presets[preset]}
            </option>
          ))}
        </select>
      </label>

      {value.preset === "custom" && (
        <div className="cal-custom">
          <div className="cal-inline">
            <span id="repeat-every">{t.repeatEvery}</span>
            <input
              className="diary-field"
              type="number"
              inputMode="numeric"
              min={1}
              aria-labelledby="repeat-every"
              value={value.interval}
              onChange={({ target }) => set({ interval: atLeastOne(target.value) })}
            />
            <select
              className="diary-field"
              aria-labelledby="repeat-every"
              value={value.unit}
              onChange={({ target }) => set({ unit: target.value as RecurrenceUnit })}
            >
              {UNITS.map((unit) => (
                <option key={unit} value={unit}>
                  {t.units[unit]}
                </option>
              ))}
            </select>
          </div>

          {value.unit === "week" && (
            <fieldset className="cal-weekdays">
              <legend>{t.repeatOn}</legend>
              {letters.map((letter, day) => (
                <button
                  key={day}
                  type="button"
                  aria-pressed={value.weekdays.includes(day)}
                  aria-label={days[day]}
                  onClick={() => toggleWeekday(day)}
                >
                  {letter.toUpperCase()}
                </button>
              ))}
            </fieldset>
          )}

          <fieldset className="cal-ends">
            <legend>{t.ends}</legend>
            {ENDS.map((mode) => (
              <div key={mode} className="cal-inline">
                <label>
                  <input type="radio" name="rec-end" checked={value.end.mode === mode} onChange={() => setEnd({ mode })} />
                  {{ never: t.endsNever, onDate: t.endsOn, after: t.endsAfter }[mode]}
                </label>
                {mode === "onDate" && (
                  <input
                    className="diary-field"
                    type="date"
                    aria-label={`${t.ends}: ${t.endsOn}`}
                    value={value.end.date}
                    min={startKey}
                    onChange={({ target }) => setEnd({ mode, date: target.value })}
                  />
                )}
                {mode === "after" && (
                  <>
                    <input
                      className="diary-field"
                      type="number"
                      inputMode="numeric"
                      min={1}
                      aria-label={`${t.ends}: ${t.endsAfter}`}
                      value={value.end.count}
                      onChange={({ target }) => setEnd({ mode, count: atLeastOne(target.value) })}
                    />
                    {t.endsTimes}
                  </>
                )}
              </div>
            ))}
          </fieldset>
        </div>
      )}

      {value.preset !== "none" && <p className="cal-note">{describeRecurrence(value, startKey, language)}</p>}
    </div>
  )
}
