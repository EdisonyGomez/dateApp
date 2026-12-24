import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { AgendaView } from "@/components/calendar/AgendaView"
import { CalendarToolbar, type CalendarView } from "@/components/calendar/CalendarToolbar"
import { DayPanel } from "@/components/calendar/DayPanel"
import { DeletePlanDialog, type DeleteMode } from "@/components/calendar/DeletePlanDialog"
import { HolidayDialog } from "@/components/calendar/HolidayDialog"
import { MonthBoard, type BoardRef } from "@/components/calendar/MonthBoard"
import type { PlanActions } from "@/components/calendar/PlanCard"
import { PlanDetail } from "@/components/calendar/PlanDetail"
import { PlanForm } from "@/components/calendar/PlanForm"
import { calendarTexts } from "@/components/calendar/texts"
import { TimeGridView } from "@/components/calendar/TimeGridView"
import { UpcomingPlans } from "@/components/calendar/UpcomingPlans"
import { useBoardStaging } from "@/components/calendar/useBoardStaging"
import { HeartDrift } from "@/components/diary/HeartDrift"
import { useAuth } from "@/contexts/AuthProvider"
import { useGoogleCalendar } from "@/hooks/useGoogleCalendar"
import { useLanguage, useTexts } from "@/hooks/useLanguage"
import { useNotifications } from "@/hooks/useNotifications"
import { useReminderScheduler } from "@/hooks/useReminderScheduler"
import { useSharedPlans, type NewPlanInput, type Plan } from "@/hooks/useSharedPlans"
import { useWeather } from "@/hooks/useWeather"
import { boardOf } from "@/lib/calendar/board"
import { holidaysByDateKey, type Holiday } from "@/lib/calendar/holidays"
import { occurrencesByDay, upcomingOccurrences, type Occurrence } from "@/lib/calendar/recurrence"
import { addDays, daysBetween, formatKey, formatRange, keyFromDate } from "@/lib/date"
import { pathTo } from "@/lib/diary/views"
import { textsNow } from "@/lib/i18n"
import "@/components/calendar/calendar.css"

/** "2026-12" */
const monthOf = (key: string) => key.slice(0, 7)

/** Lo que se está escribiendo: un plan que ya existe, o uno nuevo quizá con día y hora. */
type Writing = { plan: Plan } | { date?: string; time?: string }

export function SharedCalendar({ today }: { today: string }) {
  const { user, partner } = useAuth()
  const t = useTexts(calendarTexts)
  const language = useLanguage()
  const notif = useNotifications()
  const weather = useWeather()

  const onPartnerInsert = useCallback(
    (plan: Plan) => {
      notif.notify(textsNow(calendarTexts).partnerAdded(partner?.name, plan.is_task), {
        body: plan.title,
        tag: `partner-${plan.id}`,
      })
    },
    [notif, partner],
  )
  const {
    plans,
    loading,
    addPlan,
    updatePlan,
    removePlan,
    deleteOccurrence,
    deleteFutureFrom,
    isOccurrenceDone,
    toggleOccurrence,
    refetch,
  } = useSharedPlans({ onPartnerInsert })
  useReminderScheduler(plans, notif.notify)
  const google = useGoogleCalendar({ onSynced: refetch })

  // "✓ Hecho" desde la notificación: /?complete=<planId>&date=<YYYY-MM-DD>
  useEffect(() => {
    if (plans.length === 0) return
    const params = new URLSearchParams(window.location.search)
    const planId = params.get("complete")
    const date = params.get("date")
    if (!planId || !date) return
    const plan = plans.find((p) => p.id === planId)
    if (plan && !isOccurrenceDone(plan, date)) toggleOccurrence(plan, date)
    // limpia la URL para no re-disparar; al recargar se vuelve al calendario
    window.history.replaceState(window.history.state, "", pathTo("calendar"))
  }, [plans, isOccurrenceDone, toggleOccurrence])

  /* ───────── qué se ve ───────── */

  const [view, setView] = useState<CalendarView>("month")
  /** el día elegido decide también qué mes, semana o día se ve */
  const [day, setDay] = useState(today)
  const [direction, setDirection] = useState(0)
  const [writing, setWriting] = useState<Writing | null>(null)
  const [opened, setOpened] = useState<Occurrence | null>(null)
  const [doomed, setDoomed] = useState<Occurrence | null>(null)
  const [holiday, setHoliday] = useState<Holiday | null>(null)

  const month = monthOf(day)
  const [year, monthNumber] = month.split("-").map(Number)
  const { first, last } = useMemo(() => {
    const [y, m, d] = day.split("-").map(Number)
    if (view === "week") {
      const sunday = addDays(day, -new Date(y, m - 1, d).getDay())
      return { first: sunday, last: addDays(sunday, 6) }
    }
    if (view === "month") return { first: `${monthOf(day)}-01`, last: keyFromDate(new Date(y, m, 0)) }
    return { first: day, last: day }
  }, [view, day])

  const occurrences = useMemo(() => occurrencesByDay(plans, first, last), [plans, first, last])
  const holidays = useMemo(() => {
    const byDay = new Map<string, Holiday[]>()
    for (const year of new Set([first, last].map((key) => Number(key.slice(0, 4)))))
      holidaysByDateKey(year).forEach((list, key) => byDay.set(key, [...(byDay.get(key) ?? []), ...list]))
    return byDay
  }, [first, last])
  const upcoming = useMemo(() => upcomingOccurrences(plans, today, 365), [plans, today])

  const isDone = useCallback(({ plan, dateKey }: Occurrence) => isOccurrenceDone(plan, dateKey), [isOccurrenceDone])
  const board = useMemo(
    () => boardOf({ year, month: monthNumber - 1, today, occurrences, holidays, isDone }),
    [year, monthNumber, today, occurrences, holidays, isDone],
  )
  const cell = board.days.find(({ key }) => key === day)

  /* ───────── los avatares ───────── */

  const boardRef = useRef<BoardRef>(null)
  const avatars = useBoardStaging({
    board: boardRef,
    shown: view === "month" && !writing,
    alone: !partner,
    month,
    level: board.days.find(({ today }) => today)?.level ?? 0,
  })
  const latest = useRef({ avatars, board, day })
  latest.current = { avatars, board, day }

  /* ───────── moverse ───────── */

  const go = useCallback((key: string) => {
    setDirection(monthOf(key).localeCompare(monthOf(latest.current.day)))
    setDay(key)
  }, [])
  const pick = useCallback(
    (key: string) => {
      go(key)
      const { avatars, board } = latest.current
      const cell = board.days.find((cell) => cell.key === key)
      if (cell) avatars.look(cell, textsNow(calendarTexts).countdown(daysBetween(today, key)))
    },
    [go, today],
  )
  const shift = useCallback(
    (step: 1 | -1) => {
      if (view === "week") return go(addDays(day, step * 7))
      if (view === "day") return go(addDays(day, step))
      const target = keyFromDate(new Date(year, monthNumber - 1 + step, 1))
      go(monthOf(target) === monthOf(today) ? today : target)
    },
    [view, day, year, monthNumber, today, go],
  )

  const title = {
    month: formatKey(day, { month: "long", year: "numeric" }, language),
    week: formatRange(first, last, language),
    day: formatKey(day, { weekday: "long", month: "long", day: "numeric" }, language),
    agenda: t.views.agenda,
  }[view]

  /* ───────── cambiar los planes ───────── */

  /** Empuja los cambios a Google en segundo plano, si está conectado. */
  const syncGoogleSoon = () => {
    if (google.status?.connected) void google.sync({ silent: true, background: true })
  }

  const write = (what: Writing) => {
    setOpened(null)
    setWriting(what)
    scrollTo(0, 0)
  }
  const save = async (input: NewPlanInput) => {
    const editing = writing && "plan" in writing ? writing.plan : null
    const ok = editing ? await updatePlan(editing.id, input) : await addPlan(input)
    if (!ok) return false
    setWriting(null)
    go(input.date)
    scrollTo(0, 0)
    if (!editing) avatars.welcome(input.date, t.newInBoard)
    syncGoogleSoon()
    return true
  }
  const toggle = (occurrence: Occurrence) => {
    if (!isDone(occurrence)) avatars.cheer(occurrence.dateKey)
    void toggleOccurrence(occurrence.plan, occurrence.dateKey)
  }
  const remove = async (mode: DeleteMode) => {
    const { plan, dateKey } = doomed!
    setDoomed(null)
    if (mode === "this") await deleteOccurrence(plan, dateKey)
    else if (mode === "future") await deleteFutureFrom(plan, dateKey)
    else await removePlan(plan.id)
    syncGoogleSoon()
  }

  const actions: PlanActions = {
    isDone,
    onToggle: toggle,
    onOpen: setOpened,
  }

  return (
    <div className="cal">
      <HeartDrift where="page" wash />
      {writing ? (
        <div className="cal-page cal-page--form">
          <PlanForm
            initial={"plan" in writing ? writing.plan : null}
            prefill={"plan" in writing ? null : writing}
            onSubmit={save}
            onCancel={() => setWriting(null)}
          />
        </div>
      ) : (
        <div className="cal-page" aria-busy={loading}>
          <CalendarToolbar
            title={title}
            view={view}
            onView={setView}
            onShift={shift}
            atToday={day === today}
            onToday={() => pick(today)}
            onAdd={() => write(view === "agenda" || day < today ? {} : { date: day })}
            weather={weather}
            notifications={
              notif.supported
                ? {
                    on: notif.permission === "granted",
                    enable: () => void (notif.pushConfigured && user ? notif.enablePush(user.id) : notif.requestPermission()),
                  }
                : null
            }
            google={{
              state: google.status?.connected ? "on" : google.needsReconnect ? "expired" : "off",
              busy: google.connecting || google.syncing,
              email: google.status?.email,
              onPress: () => void (google.status?.connected ? google.sync() : google.connect()),
            }}
          />

          {view === "month" && (
            <>
              <div className="cal-month">
                <MonthBoard
                  ref={boardRef}
                  board={board}
                  month={month}
                  direction={direction}
                  selected={day}
                  avatarsOnToday={avatars.status !== "unavailable"}
                  onSelect={pick}
                  onShift={shift}
                />
                {cell && <DayPanel cell={cell} today={today} onAdd={() => write({ date: day })} {...actions} />}
              </div>
              {!loading && <UpcomingPlans occurrences={upcoming} today={today} {...actions} />}
            </>
          )}
          {(view === "week" || view === "day") && (
            <TimeGridView
              key={view}
              days={Array.from({ length: view === "week" ? 7 : 1 }, (_, i) => addDays(first, i))}
              today={today}
              occurrences={occurrences}
              holidays={holidays}
              isDone={isDone}
              onOpen={setOpened}
              onHoliday={setHoliday}
              onCreateAt={(date, time) => write({ date, time })}
            />
          )}
          {view === "agenda" && !loading && <AgendaView occurrences={upcoming} today={today} {...actions} />}
        </div>
      )}

      {opened && (
        <PlanDetail
          occurrence={opened}
          done={opened.plan.is_task && isOccurrenceDone(plans.find(({ id }) => id === opened.plan.id) ?? opened.plan, opened.dateKey)}
          isOwner={!!user && opened.plan.created_by === user.id}
          onToggle={() => {
            toggle({ ...opened, plan: plans.find(({ id }) => id === opened.plan.id) ?? opened.plan })
            setOpened(null)
          }}
          onEdit={() => write({ plan: opened.plan })}
          onDelete={() => {
            setDoomed(opened)
            setOpened(null)
          }}
          onClose={() => setOpened(null)}
        />
      )}
      {doomed && <DeletePlanDialog plan={doomed.plan} onChoice={(mode) => void remove(mode)} onCancel={() => setDoomed(null)} />}
      {holiday && <HolidayDialog holiday={holiday} onClose={() => setHoliday(null)} />}
    </div>
  )
}
