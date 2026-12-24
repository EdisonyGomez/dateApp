import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { useCouple } from "@/hooks/useCouple"
import { useLanguage } from "@/hooks/useLanguage"
import type { Theater } from "@/lib/avatars/engine"
import { silentTroupe } from "@/lib/avatars/troupe"
import { useDeviceTier } from "@/lib/useDeviceTier"
import { TheaterContext, type TheaterState } from "./theater"
import "./avatars.css"

/** Trae el motor 3D aparte y pone a los dos avatares por encima de la página. */
export function AvatarTheater({ children }: { children: ReactNode }) {
  const tier = useDeviceTier()
  const { me, partner, loading } = useCouple()
  const language = useLanguage()
  const layer = useRef<HTMLDivElement>(null)
  const [theater, setTheater] = useState<Theater | null>(null)
  const [available, setAvailable] = useState(true)

  useEffect(() => {
    let wanted = true
    let opened: Theater | null = null
    setAvailable(true)
    import("@/lib/avatars/engine")
      .then(({ openTheater }) => {
        if (!wanted) return
        opened = openTheater(layer.current!, {
          still: tier === "reduced",
          economy: tier === "lite",
          onAvailable: setAvailable,
        })
        setTheater(opened)
      })
      .catch((error) => {
        if (!wanted) return
        console.warn("Sin avatares 3D:", error)
        setAvailable(false)
      })
    return () => {
      wanted = false
      setTheater(null)
      opened?.dispose()
    }
  }, [tier])

  const saved = useRef<() => void>(() => {})
  saved.current = () => {
    if (!theater || loading) return
    theater.troupe
      .cast({ me: me.look, partner: partner?.look ?? null }, { me: me.name, partner: partner?.name ?? "" })
      .catch((error) => {
        console.warn("No se pudieron armar los avatares:", error)
        setAvailable(false)
      })
  }
  const wearSaved = useCallback(() => saved.current(), [])
  // el idioma también: los botones para tocarlos dicen a quién se saluda
  useEffect(wearSaved, [wearSaved, theater, loading, me, partner, language])

  const state = useMemo(
    (): TheaterState => ({
      troupe: theater?.troupe ?? silentTroupe,
      portraits: theater?.portraits ?? null,
      status: !available ? "unavailable" : theater ? "ready" : "loading",
      wearSaved,
    }),
    [theater, available, wearSaved],
  )

  return (
    <TheaterContext.Provider value={state}>
      <div className="avatar-theater">
        {children}
        <div ref={layer} className="avatar-layer" hidden={!available} />
      </div>
    </TheaterContext.Provider>
  )
}
