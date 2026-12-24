import { useEffect, useRef, type CSSProperties } from "react"
import { Repeat } from "lucide-react"
import { useLanguage, useTexts } from "@/hooks/useLanguage"
import { categoryOf } from "@/lib/calendar/eventCategory"
import type { Holiday } from "@/lib/calendar/holidays"
import type { Occurrence } from "@/lib/calendar/recurrence"
import { holidayTexts } from "@/lib/calendar/texts"
import { formatKey } from "@/lib/date"
import { CategoryFigure } from "./CategoryFigure"
import { Flag } from "./Flag"
import { calendarTexts } from "./texts"

/** px por hora; el mismo número está en calendar.css (--hour) */
const HOUR = 52
const HOURS = Array.from({ length: 24 }, (_, hour) => hour)

const minutesOf = (time: string): number => {
  const [hours, minutes] = time.split(":").map(Number)
  return (hours || 0) * 60 + (minutes || 0)
}
const timeOf = (minutes: number): string =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`
const isTimed = ({ plan }: Occurrence) => !!plan.time && !plan.all_day

interface Positioned {
  occurrence: Occurrence
  start: number
  end: number
  lane: number
}

/** Reparte en carriles los eventos que se cruzan. */
const layout = (occurrences: Occurrence[]): { events: Positioned[]; lanes: number } => {
  const laneEnds: number[] = []
  const events = occurrences
    .filter(isTimed)
    .map((occurrence) => {
      const start = minutesOf(occurrence.plan.time!)
      const { end_time } = occurrence.plan
      return { occurrence, start, end: end_time ? Math.max(minutesOf(end_time), start + 30) : start + 60, lane: 0 }
    })
    .sort((a, b) => a.start - b.start)
  for (const event of events) {
    const free = laneEnds.findIndex((end) => end <= event.start)
    event.lane = free === -1 ? laneEnds.length : free
    laneEnds[event.lane] = event.end
  }
  return { events, lanes: Math.max(1, laneEnds.length) }
}

interface Props {
  days: string[]
  today: string
  occurrences: Map<string, Occurrence[]>
  holidays: Map<string, Holiday[]>
  isDone(occurrence: Occurrence): boolean
  onOpen(occurrence: Occurrence): void
  onHoliday(holiday: Holiday): void
  onCreateAt(key: string, time: string): void
}

/** La semana o un día, hora por hora. */
export function TimeGridView({ days, today, occurrences, holidays, isDone, onOpen, onHoliday, onCreateAt }: Props) {
  const t = useTexts(calendarTexts)
  const names = useTexts(holidayTexts)
  const language = useLanguage()
  const hours = useRef<HTMLDivElement>(null)

  // empieza a la vista de la mañana, y en el celular con hoy en pantalla
  useEffect(() => {
    const scroller = hours.current!
    scroller.scrollTop = 7 * HOUR - 14
    const now = scroller.querySelector<HTMLElement>("[data-now]")
    if (now) scroller.scrollLeft = now.offsetLeft - 70
  }, [])

  const block = (occurrence: Occurrence, more: CSSProperties = {}) => {
    const { plan, recurring } = occurrence
    return (
      <button
        key={plan.id}
        type="button"
        className="week-event"
        data-done={(plan.is_task && isDone(occurrence)) || undefined}
        style={{ "--c": categoryOf(plan.category).color, ...more } as CSSProperties}
        onClick={(event) => {
          event.stopPropagation()
          onOpen(occurrence)
        }}
      >
        <CategoryFigure category={plan.category} />
        <span>
          <strong>{plan.title}</strong>
          {isTimed(occurrence) && (
            <small>
              {plan.time}
              {recurring && <Repeat />}
            </small>
          )}
        </span>
      </button>
    )
  }

  return (
    <div ref={hours} className="week" style={{ "--days": days.length } as CSSProperties}>
      <div className="week-head">
        <span />
        {days.map((key) => (
          <h2 key={key} data-now={key === today || undefined}>
            {formatKey(key, { weekday: "short" }, language).replace(".", "")}
            <b>{formatKey(key, { day: "numeric" }, language)}</b>
          </h2>
        ))}
        <span className="week-hour">{t.allDay}</span>
        {days.map((key) => (
          <div key={key} className="week-allday">
            {(holidays.get(key) ?? []).map((holiday) => (
              <button key={holiday.id + holiday.country} type="button" className="week-holiday" onClick={() => onHoliday(holiday)}>
                <Flag country={holiday.country} />
                {names[holiday.id][0]}
              </button>
            ))}
            {(occurrences.get(key) ?? []).filter((occurrence) => !isTimed(occurrence)).map((occurrence) => block(occurrence))}
          </div>
        ))}
      </div>
      <div className="week-body">
        <div className="week-hours" aria-hidden>
          {HOURS.map((hour) => (
            <span key={hour}>{hour > 0 && timeOf(hour * 60)}</span>
          ))}
        </div>
        {days.map((key) => {
          const { events, lanes } = layout(occurrences.get(key) ?? [])
          return (
            <div
              key={key}
              className="week-day"
              data-now={(key === today && days.length > 1) || undefined}
              onClick={({ clientY, currentTarget }) => {
                const y = clientY - currentTarget.getBoundingClientRect().top
                const halves = Math.floor((y / HOUR) * 2)
                onCreateAt(key, timeOf(Math.min(Math.max(halves, 0), 47) * 30))
              }}
            >
              {events.map(({ occurrence, start, end, lane }) =>
                block(occurrence, {
                  top: (start / 60) * HOUR,
                  height: Math.max(((end - start) / 60) * HOUR - 6, 28),
                  left: `calc(${(lane / lanes) * 100}% + 3px)`,
                  width: `calc(${100 / lanes}% - 6px)`,
                }),
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
