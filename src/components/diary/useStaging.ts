/** Lleva a los avatares al lugar que toca dentro del diario: la escena, las cartas o el buscador. */

import { useCallback, useEffect, useRef, type RefObject } from "react"
import type { MoveName } from "@/lib/avatars/engine/moves"
import { homePlacement, letterPlacement, panelPlacement, type LetterBox, type View } from "@/lib/avatars/placement"
import type { Home, Placement, Role, Troupe } from "@/lib/avatars/troupe"
import type { SceneRef } from "./PaperScene"

/** lo que se espera a que la página se quede quieta */
export const SETTLE_MS = 220
/** cuánto de la escena tiene que quedar a la vista para que sigan en ella */
const SCENE_LEFT = 170

export const viewNow = (): View => ({ width: document.documentElement.clientWidth, height: innerHeight, scrollY })

interface Props {
  troupe: Troupe
  scene: RefObject<SceneRef>
  letters: RefObject<HTMLElement>
  panel: RefObject<HTMLElement>
  searching: boolean
  alone: boolean
  night: boolean
  /** qué hace quien se sienta en esa carta */
  moveFor(letterId: string): MoveName
  /** volvieron a la escena después de estar en otro lado */
  onReturn(): void
}

export function useStaging(props: Props) {
  const { troupe, searching, night, letters } = props
  const latest = useRef(props)
  latest.current = props

  const isHome = useCallback(() => {
    const scene = latest.current.scene.current
    return !!scene && scrollY < scene.measure().scene.height - SCENE_LEFT
  }, [])

  const home = useCallback((): Home => {
    const { scene, night, alone } = latest.current
    return homePlacement({ ...scene.current!.measure(), night, alone }, viewNow())
  }, [])

  const onLetters = useCallback((): Placement => {
    const { letters, moveFor } = latest.current
    const cards = letters.current?.querySelectorAll<HTMLElement>("[data-letter]") ?? []
    const boxes = [...cards].map(
      (card): LetterBox => ({ id: card.dataset.letter!, by: card.dataset.by as Role, box: card.getBoundingClientRect() }),
    )
    const bar = document.querySelector(".diary-bar")?.clientHeight ?? 0
    const placement = letterPlacement(boxes, bar, viewNow())
    for (const spot of Object.values(placement.spots)) if (spot) spot.act = moveFor(spot.key!)
    return placement
  }, [])

  const wasHome = useRef(false)
  /** Los para en la escena, sin decirles qué hacer. */
  const goHome = useCallback(
    (again = false): Home => {
      const place = home()
      if (!wasHome.current || again) latest.current.troupe.place("casa", place, again)
      wasHome.current = true
      return place
    },
    [home],
  )
  /** `again`: vuelven a llegar desde arriba aunque ya estuvieran ahí */
  const settle = useCallback(
    (again = false) => {
      const { troupe, searching, panel } = latest.current
      if (searching && panel.current) {
        wasHome.current = false
        troupe.place("buscador", panelPlacement(panel.current.getBoundingClientRect(), viewNow()), again)
      } else if (isHome()) {
        if (wasHome.current && !again) return
        troupe.live(goHome(again))
        latest.current.onReturn()
      } else {
        wasHome.current = false
        troupe.place("cartas", onLetters(), again)
      }
    },
    [goHome, isHome, onLetters],
  )

  // cuando llega el 3D, los de verdad todavía no están en ningún lado
  useEffect(() => {
    wasHome.current = false
  }, [troupe])

  const wasNight = useRef(night)
  useEffect(() => {
    if (wasNight.current === night) return
    wasNight.current = night
    settle(true)
  }, [night, settle])

  useEffect(() => {
    let timer = 0
    let width = innerWidth
    const soon = (again = false) => {
      clearTimeout(timer)
      timer = window.setTimeout(() => settle(again), SETTLE_MS)
    }
    const onScroll = () => soon()
    // en el teléfono la barra del navegador también cambia el alto: eso no los mueve de sitio
    const onResize = () => {
      const turned = Math.abs(innerWidth - width) > 1
      width = innerWidth
      soon(turned)
    }
    addEventListener("scroll", onScroll, { passive: true })
    addEventListener("resize", onResize)
    // una carta que se abre o una foto que carga corre a las de abajo
    const observer = new ResizeObserver(() => soon())
    if (letters.current) observer.observe(letters.current)
    return () => {
      clearTimeout(timer)
      removeEventListener("scroll", onScroll)
      removeEventListener("resize", onResize)
      observer.disconnect()
    }
  }, [settle, letters, searching])

  return { isHome, goHome, settle }
}
