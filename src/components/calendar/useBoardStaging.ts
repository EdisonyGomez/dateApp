/** Los avatares en el calendario: se paran sobre hoy, miran el día que se toca y celebran. */

import { useCallback, useEffect, useRef, type RefObject } from "react"
import { useTheater } from "@/components/avatars/theater"
import { SETTLE_MS, viewNow } from "@/components/diary/useStaging"
import { calendarPlacement } from "@/lib/avatars/placement"
import type { DayCell } from "@/lib/calendar/board"
import { FIGURE_OF } from "@/lib/calendar/figures"
import type { BoardRef } from "./MonthBoard"

/** lo que tardan las baldosas en terminar de voltearse */
const FLIP_MS = 620

interface Props {
  board: RefObject<BoardRef>
  /** el tablero está a la vista */
  shown: boolean
  /** no hay pareja vinculada */
  alone: boolean
  /** si cambia, el tablero se volvió a armar */
  month: string
  /** cuánto sube el bloque de hoy */
  level: number
}

export function useBoardStaging({ board, shown, alone, month, level }: Props) {
  const { troupe, status } = useTheater()

  const settle = useCallback(() => {
    if (board.current) troupe.place("calendario", calendarPlacement({ ...board.current.measure(), alone }, viewNow()))
  }, [troupe, board, alone])

  useEffect(() => {
    if (!shown) return troupe.leave()
    const timer = setTimeout(settle, FLIP_MS)
    return () => clearTimeout(timer)
  }, [troupe, settle, shown, month, level])

  useEffect(() => {
    if (!shown) return
    let timer = 0
    const soon = () => {
      clearTimeout(timer)
      timer = window.setTimeout(settle, SETTLE_MS)
    }
    addEventListener("resize", soon)
    // lo que cambie de alto encima del tablero lo corre
    const observer = new ResizeObserver(soon)
    observer.observe(document.body)
    return () => {
      clearTimeout(timer)
      removeEventListener("resize", soon)
      observer.disconnect()
    }
  }, [settle, shown])

  const waiting = useRef(0)
  useEffect(() => () => clearTimeout(waiting.current), [])

  /** dónde está un día en la página, si el tablero lo tiene */
  const spotOf = (key: string) => {
    const box = board.current?.day(key)?.getBoundingClientRect()
    return box && { x: box.left + box.width / 2, y: box.top + scrollY }
  }

  return {
    status,
    /** se tocó un día */
    look(cell: DayCell, words: string) {
      troupe.watch(board.current?.day(cell.key) ?? null)
      if (!cell.lead) return
      const { move } = FIGURE_OF[cell.lead.plan.category]
      troupe.act("me", move, { thenRest: true })
      troupe.act("partner", move, { thenRest: true })
      troupe.say("me", words, 2.2)
    },
    /** se cumplió una tarea */
    cheer(key: string) {
      const spot = spotOf(key)
      if (spot) troupe.confetti(spot.x, spot.y)
      troupe.act("me", "emocionado", { thenRest: true })
      troupe.act("partner", "feliz", { thenRest: true })
    },
    /** apareció un plan nuevo: se espera a que ellos lleguen al tablero */
    welcome(key: string, words: string) {
      clearTimeout(waiting.current)
      waiting.current = window.setTimeout(() => {
        const spot = spotOf(key)
        if (spot) troupe.hearts(spot.x, spot.y)
        troupe.act("me", "emocionado", { thenRest: true })
        troupe.say("me", words, 2.6)
      }, FLIP_MS + 900)
    },
  }
}
