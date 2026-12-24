import { Bell, BellRing, ChevronLeft, ChevronRight, Loader2, Plus } from "lucide-react"
import { GoogleIcon } from "@/components/icons/GoogleIcon"
import { useTexts } from "@/hooks/useLanguage"
import type { Weather } from "@/hooks/useWeather"
import { calendarTexts } from "./texts"
import { WeatherCharm } from "./WeatherCharm"

export const VIEWS = ["month", "week", "day", "agenda"] as const
export type CalendarView = (typeof VIEWS)[number]

interface Props {
  title: string
  view: CalendarView
  onView(view: CalendarView): void
  onShift(direction: 1 | -1): void
  /** ya se está viendo el día de hoy */
  atToday: boolean
  onToday(): void
  onAdd(): void
  weather: Weather
  /** null si el equipo no admite notificaciones */
  notifications: { on: boolean; enable(): void } | null
  google: {
    state: "off" | "expired" | "on"
    busy: boolean
    email?: string | null
    onPress(): void
  }
}

export function CalendarToolbar(props: Props) {
  const { title, view, onView, onShift, atToday, onToday, onAdd, weather, notifications, google } = props
  const t = useTexts(calendarTexts)
  const googleLabel = { on: t.google.sync(google.email), expired: t.google.expired, off: t.google.connect }[google.state]

  return (
    <header className="cal-bar">
      <div className="cal-when">
        <h1 aria-live="polite">{title}</h1>
        {view !== "agenda" && (
          <div className="cal-steps">
            <button type="button" className="diary-round" aria-label={t.previous} onClick={() => onShift(-1)}>
              <ChevronLeft />
            </button>
            <button type="button" className="diary-round" aria-label={t.next} onClick={() => onShift(1)}>
              <ChevronRight />
            </button>
            <button type="button" className="diary-quiet" disabled={atToday} onClick={onToday}>
              {t.today}
            </button>
          </div>
        )}
      </div>
      <div className="cal-extras">
        <WeatherCharm weather={weather} />
        {notifications && (
          <button
            type="button"
            className="diary-round"
            title={notifications.on ? t.notificationsOn : t.enableNotifications}
            aria-label={notifications.on ? t.notificationsOn : t.enableNotifications}
            onClick={notifications.enable}
          >
            {notifications.on ? <BellRing /> : <Bell />}
          </button>
        )}
        <button
          type="button"
          className="diary-round cal-google"
          data-state={google.state}
          title={googleLabel}
          aria-label={googleLabel}
          aria-busy={google.busy}
          disabled={google.busy}
          onClick={google.onPress}
        >
          {google.busy ? <Loader2 /> : <GoogleIcon />}
        </button>
      </div>
      <div className="diary-switch cal-views" role="group" aria-label={t.title}>
        {VIEWS.map((option) => (
          <button key={option} type="button" aria-pressed={view === option} onClick={() => onView(option)}>
            {t.views[option]}
          </button>
        ))}
      </div>
      <button type="button" className="diary-main cal-add" onClick={onAdd}>
        <Plus />
        <span>{t.addShort}</span>
      </button>
    </header>
  )
}
