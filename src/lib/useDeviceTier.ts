/**
 * ───────────────────────────────────────────────
 *  useDeviceTier — capacidad del dispositivo
 * ───────────────────────────────────────────────
 *  Única fuente de verdad para decidir qué capas visuales corren.
 *  El "wow" no puede romper el mobile: siempre hay degradación.
 *
 *   - 'reduced': se pidió menos movimiento, en el equipo o en el menú → sin 3D ni scrub.
 *   - 'lite':    dispositivo modesto → reveals sí, WebGL no.
 *   - 'full':    todo (iPhone/Android modernos incluidos).
 */

import { useEffect, useState } from "react"
import { useSetting } from "@/hooks/useLanguage"
import { motionSetting } from "./motionSetting"

export type DeviceTier = "full" | "lite" | "reduced"

const REDUCED_MQ = "(prefers-reduced-motion: reduce)"

const compute = (): DeviceTier => {
  if (window.matchMedia(REDUCED_MQ).matches) return "reduced"
  const cores = navigator.hardwareConcurrency ?? 8
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8
  if (cores < 4 || mem < 4) return "lite"
  return "full"
}

export function useDeviceTier(): DeviceTier {
  // desde el primer render: si no, un equipo modesto alcanza a pedir el bundle 3D
  const [tier, setTier] = useState<DeviceTier>(compute)

  useEffect(() => {
    const mq = window.matchMedia(REDUCED_MQ)
    const onChange = () => setTier(compute())
    mq.addEventListener("change", onChange)
    return () => mq.removeEventListener("change", onChange)
  }, [])

  return useSetting(motionSetting) === "off" ? "reduced" : tier
}
