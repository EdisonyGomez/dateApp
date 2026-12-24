import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react"
import { glide, settleTime, type Way } from "@/lib/reader/paper"

interface State {
  /** la vista donde está abierto; 0 = cerrado */
  spread: number
  /** la hoja que está en el aire; cerrado, la tapa siempre está montada */
  leaf: number | null
}

interface Options {
  last: number
  /** dibuja la hoja `leaf` levantada `lift` */
  paint(leaf: number | null, lift: number): void
}

const at = (spread: number): State => ({ spread, leaf: spread === 0 ? 0 : null })
/** la tapa pesa más que una hoja */
const COVER_SLOWER = 1.35

/** El movimiento del libro: una hoja a la vez, que se puede soltar, seguir o adelantar. */
export function useTurning({ last, paint }: Options) {
  const [state, setState] = useState<State>(() => at(0))
  const live = useRef({ ...at(0), lift: 0, to: 0, frame: 0 })
  const latest = useRef({ last, paint })
  latest.current = { last, paint }

  const draw = useCallback(() => latest.current.paint(live.current.leaf, live.current.lift), [])
  // la hoja se monta con el cambio de estado: se dibuja antes de que se vea
  useLayoutEffect(draw)
  useEffect(() => () => cancelAnimationFrame(live.current.frame), [])

  /** Deja el libro quieto en esa vista. */
  const rest = useCallback((spread: number) => {
    cancelAnimationFrame(live.current.frame)
    live.current = { ...at(spread), lift: 0, to: 0, frame: 0 }
    setState(at(spread))
  }, [])

  const canTurn = useCallback(
    (way: Way) => (way === "next" ? live.current.spread < latest.current.last : live.current.spread > 0),
    [],
  )

  /** Toma la hoja de ese lado; si otra estaba por caer, la acuesta de una vez. */
  const hold = useCallback(
    (way: Way): boolean => {
      const { leaf: flying, to, spread, frame } = live.current
      cancelAnimationFrame(frame)
      if (flying !== null && Number.isInteger(to) && flying + to !== spread) rest(flying + to)
      if (!canTurn(way)) return false
      const flat = way === "next" ? 0 : 1
      const leaf = live.current.spread - flat
      if (live.current.leaf !== leaf) {
        live.current.leaf = leaf
        live.current.lift = flat
        setState({ spread: live.current.spread, leaf })
      }
      live.current.to = flat
      return true
    },
    [rest, canTurn],
  )

  const lift = useCallback(
    (amount: number) => {
      live.current.lift = amount
      draw()
    },
    [draw],
  )

  /** La suelta para que caiga de un lado (0 o 1), o la deja apenas levantada. */
  const letGo = useCallback(
    (to: number, speed = 0) => {
      const { current } = live
      if (current.leaf === null) return
      const from = current.lift
      const seconds = settleTime(from, to) * (current.leaf === 0 ? COVER_SLOWER : 1)
      const start = performance.now()
      current.to = to
      cancelAnimationFrame(current.frame)
      const step = (now: number) => {
        const time = Math.max(0, now - start) / 1000 / seconds
        lift(glide(from, to, speed, seconds, time))
        if (time < 1) live.current.frame = requestAnimationFrame(step)
        else if (to === 0 || to === 1) rest(live.current.leaf! + to)
      }
      current.frame = requestAnimationFrame(step)
    },
    [lift, rest],
  )

  const turn = useCallback((way: Way) => hold(way) && letGo(way === "next" ? 1 : 0), [hold, letGo])

  return { ...state, live, rest, hold, lift, letGo, turn, canTurn }
}
