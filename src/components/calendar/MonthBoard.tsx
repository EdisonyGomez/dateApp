/**
 * El mes como un tablero inclinado: los días con planes suben como bloques y llevan una
 * figura encima. Es CSS 3D con botones de verdad, así el texto queda nítido y se puede usar
 * con el teclado; las medidas van en proporción al ancho del tablero (calendar.css).
 */

import {
  forwardRef,
  memo,
  useEffect,
  useImperativeHandle,
  useRef,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from "react"
import { Check } from "lucide-react"
import { useLanguage, useTexts } from "@/hooks/useLanguage"
import { dayToward, type Board, type DayCell } from "@/lib/calendar/board"
import { categoryOf } from "@/lib/calendar/eventCategory"
import { holidayTexts } from "@/lib/calendar/texts"
import { formatKey, weekdayNames } from "@/lib/date"
import type { BoardSpots } from "@/lib/avatars/placement"
import { CategoryFigure } from "./CategoryFigure"
import { Flag } from "./Flag"
import { calendarTexts } from "./texts"

export interface BoardRef {
  /** medidas en la ventana de donde se pueden parar los avatares */
  measure(): BoardSpots
  day(key: string): HTMLElement | null
}

interface Props {
  board: Board
  /** cambia con el mes: las baldosas se voltean al llegar */
  month: string
  /** hacia dónde se pasó de mes */
  direction: number
  selected: string
  /** el de hoy no lleva figura: ahí están ellos */
  avatarsOnToday: boolean
  onSelect(key: string): void
  onShift(direction: 1 | -1): void
}

/** De las casillas vacías del principio o del final, las que quedan del lado donde hay más. */
const hollowOf = (days: HTMLElement) => {
  const [before, after] = ["before", "after"].map((side) => [...days.querySelectorAll(`[data-hole="${side}"]`)])
  const run = (after.length >= before.length ? after : before).slice(-7)
  if (run.length === 0) return null
  const [first, last] = [run[0], run[run.length - 1]].map((hole) => hole.getBoundingClientRect())
  return { left: first.left, top: last.top, width: last.right - first.left, height: last.height }
}

/** lo que hay que deslizar el dedo para pasar de mes */
const SWIPE = 48

export const MonthBoard = forwardRef<BoardRef, Props>(function MonthBoard(props, ref) {
  const { board, month, direction, selected, avatarsOnToday, onSelect, onShift } = props
  const t = useTexts(calendarTexts)
  const language = useLanguage()
  const days = useRef<HTMLDivElement>(null)
  const edge = useRef<HTMLDivElement>(null)
  const byKeyboard = useRef(false)

  const dayOf = (key: string) => days.current?.querySelector<HTMLElement>(`[data-day="${key}"]`) ?? null

  useImperativeHandle(ref, () => ({
    measure: () => ({
      today: days.current?.querySelector("[data-today] .day-top")?.getBoundingClientRect() ?? null,
      hollow: days.current && hollowOf(days.current),
      edge: edge.current!.getBoundingClientRect(),
    }),
    day: dayOf,
  }))

  // con las flechas se puede llegar a un día de otro mes: el foco lo sigue cuando ya está dibujado
  useEffect(() => {
    if (!byKeyboard.current) return
    byKeyboard.current = false
    dayOf(selected)?.focus({ preventScroll: true })
  }, [selected])

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return
    const next = dayToward(selected, event.key)
    if (!next) return
    event.preventDefault()
    byKeyboard.current = true
    onSelect(next)
  }

  /* pasar de mes con el dedo */
  const touch = useRef<{ x: number; y: number } | null>(null)
  const swiped = useRef(false)
  const onPointerDown = ({ pointerType, isPrimary, clientX, clientY }: PointerEvent) => {
    swiped.current = false
    touch.current = pointerType === "touch" && isPrimary ? { x: clientX, y: clientY } : null
  }
  const onPointerUp = ({ clientX, clientY }: PointerEvent) => {
    if (!touch.current) return
    const [dx, dy] = [clientX - touch.current.x, clientY - touch.current.y]
    touch.current = null
    if (Math.abs(dx) < SWIPE || Math.abs(dx) < Math.abs(dy) * 1.5) return
    swiped.current = true
    setTimeout(() => (swiped.current = false), 80)
    onShift(dx < 0 ? 1 : -1)
  }

  const weeks = (board.before + board.days.length + board.after) / 7
  // si el día elegido no está a la vista, se entra por el primero
  const entry = board.days.some(({ key }) => key === selected) ? selected : board.days[0].key

  return (
    <div className="board-stage" style={{ "--weeks": weeks } as CSSProperties}>
      <div
        className="board-view"
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => (touch.current = null)}
        onClickCapture={(event) => swiped.current && event.stopPropagation()}
      >
        <div className="board">
          <div className="board-shade" />
          <div className="board-slab" />
          <div className="board-front" />
          <div ref={edge} className="board-edge" />
          <div className="board-names" aria-hidden>
            {weekdayNames(language, "short").map((name) => (
              <span key={name}>{name.replace(".", "")}</span>
            ))}
          </div>
          <div
            key={month}
            ref={days}
            className="board-days"
            role="group"
            aria-label={formatKey(`${month}-01`, { month: "long", year: "numeric" }, language)}
            aria-describedby="board-hint"
            data-direction={Math.sign(direction)}
            onKeyDown={onKeyDown}
          >
            {Array.from({ length: board.before }, (_, i) => (
              <span key={`antes-${i}`} className="day-hole" data-hole="before" />
            ))}
            {board.days.map((cell, i) => (
              <DayBlock
                key={cell.key}
                cell={cell}
                turn={direction < 0 ? 6 - cell.weekday : cell.weekday}
                week={Math.floor((board.before + i) / 7)}
                selected={cell.key === selected}
                entry={cell.key === entry}
                bare={cell.today && avatarsOnToday}
                covered={(board.days[i + 7]?.level ?? 0) > 0 || !!board.days[i + 7]?.today}
                onSelect={onSelect}
              />
            ))}
            {Array.from({ length: board.after }, (_, i) => (
              <span key={`despues-${i}`} className="day-hole" data-hole="after" />
            ))}
          </div>
        </div>
      </div>
      <p id="board-hint" className="sr-only">
        {t.boardHint}
      </p>
    </div>
  )
})

interface DayProps {
  cell: DayCell
  /** en qué turno se voltea al llegar el mes */
  turn: number
  week: number
  selected: boolean
  /** por aquí se entra con el tabulador */
  entry: boolean
  /** sin figura */
  bare: boolean
  /** el bloque de la semana siguiente le tapa el frente */
  covered: boolean
  onSelect(key: string): void
}

const DayBlock = memo(function DayBlock({ cell, turn, week, selected, entry, bare, covered, onSelect }: DayProps) {
  const t = useTexts(calendarTexts)
  const holidayNames = useTexts(holidayTexts)
  const language = useLanguage()
  const { key, lead, level, occurrences, holidays, done } = cell
  const raised = level > 0 || cell.today
  const stands = !!lead && !bare && (done || cell.opens)
  const count = occurrences.length > 1 && !bare && <span className="day-count">×{occurrences.length}</span>

  const label = [
    formatKey(key, { weekday: "long", day: "numeric", month: "long" }, language),
    cell.today && t.today,
    occurrences.length > 0 && `${t.events(occurrences.length)}: ${occurrences.map(({ plan }) => plan.title).join(", ")}`,
    ...holidays.map(({ id }) => holidayNames[id][0]),
  ]
    .filter(Boolean)
    .join(". ")

  return (
    <button
      type="button"
      className="day"
      data-day={key}
      data-raised={raised || undefined}
      data-today={cell.today || undefined}
      data-past={cell.past || undefined}
      data-weekend={cell.weekday === 0 || cell.weekday === 6 || undefined}
      data-done={done || undefined}
      data-joins={cell.joins || undefined}
      aria-pressed={selected}
      aria-label={label}
      tabIndex={entry ? 0 : -1}
      style={
        {
          "--level": level,
          "--turn": turn + week,
          ...(lead && { "--c": categoryOf(lead.plan.category).color }),
        } as CSSProperties
      }
      onClick={() => onSelect(key)}
    >
      {raised && <span className="day-shadow" />}
      <span className="day-lift">
        {raised && (
          <span className="day-walls">
            <span className="day-wall day-wall--left" />
            <span className="day-wall day-wall--right" />
            <span className="day-wall day-wall--front">{cell.opens && !covered && lead && <span>{lead.plan.title}</span>}</span>
          </span>
        )}
        <span className="day-top">
          {!bare && <span className="day-number">{cell.day}</span>}
          {!stands && count}
        </span>
        {/* ellos tapan el número que está arriba */}
        {bare && <span className="day-tag">{cell.day}</span>}
        {holidays.length > 0 && (
          <span className="day-pole" data-behind={raised || undefined}>
            <Flag country={holidays[0].country} />
            {holidays[1] && <Flag country={holidays[1].country} />}
          </span>
        )}
        {stands && (
          <span className={done ? "day-figure day-coin" : "day-figure"}>
            {done ? <Check strokeWidth={4} /> : <CategoryFigure category={lead.plan.category} />}
            {count}
          </span>
        )}
      </span>
    </button>
  )
})
