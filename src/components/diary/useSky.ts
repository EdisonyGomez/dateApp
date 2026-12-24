import { useLayoutEffect, useRef } from "react"

/** Avisa si la barra sigue sobre el cielo de la pantalla o ya pasó de él. */
export function useSky(height: () => number, onOverSky: (over: boolean) => void) {
  const latest = useRef({ height, onOverSky })
  latest.current = { height, onOverSky }
  useLayoutEffect(() => {
    const check = () => latest.current.onOverSky(scrollY < latest.current.height())
    check()
    addEventListener("scroll", check, { passive: true })
    addEventListener("resize", check)
    return () => {
      removeEventListener("scroll", check)
      removeEventListener("resize", check)
    }
  }, [])
}
