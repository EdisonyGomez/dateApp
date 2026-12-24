/**
 * El papel al darse vuelta. Una hoja es una fila de tiras unidas; el borde libre
 * va adelante y el lomo lo sigue, como cuando se levanta con el dedo.
 * Medidas en anchos de página: el lomo está en 0, el borde acostado en 1 o en -1.
 * `lift` va de 0 (acostada a la derecha) a 1 (acostada a la izquierda).
 */

export interface Strip {
  x: number
  z: number
  /** 0 = mirando arriba a la derecha, π = boca abajo a la izquierda */
  angle: number
}

/** cuánto se atrasa el lomo respecto al borde */
const DRAPE = 0.3
const STRIPS = 10

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value))

export function curl(lift: number, count = STRIPS, stiff = false): Strip[] {
  const drape = stiff ? 0 : DRAPE
  const strips: Strip[] = []
  let x = 0
  let z = 0
  for (let i = 0; i < count; i++) {
    const outwards = count > 1 ? i / (count - 1) : 1
    const angle = Math.PI * clamp((lift - drape * (1 - outwards)) / (1 - drape), 0, 1)
    strips.push({ x, z, angle })
    x += Math.cos(angle) / count
    z += Math.sin(angle) / count
  }
  return strips
}

/** con la perspectiva, una tira casi de canto se ve por un lado o por el otro según dónde esté */
const EDGE_ON = 0.35

/** Qué cara de la tira mira al lector. */
export function facing(angle: number): "front" | "back" | "either" {
  const past = angle - Math.PI / 2
  if (Math.abs(past) < EDGE_ON) return "either"
  return past < 0 ? "front" : "back"
}

/** Dónde queda el borde libre. */
export function edgeOf(lift: number, stiff = false): number {
  const last = curl(lift, STRIPS, stiff)[STRIPS - 1]
  return last.x + Math.cos(last.angle) / STRIPS
}

/** Al revés: cuánto hay que levantarla para que el borde quede ahí. */
export function liftFor(edge: number, stiff = false): number {
  if (edge >= 1) return 0
  if (edge <= -1) return 1
  let low = 0
  let high = 1
  for (let i = 0; i < 24; i++) {
    const middle = (low + high) / 2
    if (edgeOf(middle, stiff) > edge) low = middle
    else high = middle
  }
  return (low + high) / 2
}

export type Way = "next" | "prev"

/** Cuánto se mueve el borde por cada paso del dedo, según de dónde la tomó. */
export function dragReach(way: Way, grab: number, perView: 1 | 2): number {
  if (perView === 2) return 2 / clamp(way === "next" ? 1 + grab : 1 - grab, 1, 2)
  // con una sola página el dedo no puede llegar hasta el otro lado
  return 2 / (clamp(way === "next" ? grab : 1 - grab, 0.5, 1) * 0.85)
}

const FLICK = 0.3

/** ¿Termina de darse vuelta? `speed` en vueltas por segundo. */
export const turnsOver = (lift: number, speed: number): boolean => (Math.abs(speed) > FLICK ? speed > 0 : lift > 0.5)

/** Segundos que tarda en acostarse. */
export const settleTime = (from: number, to: number): number => 0.24 + 0.62 * Math.sqrt(Math.abs(to - from))

/** Sale con la velocidad que traía y llega sin rebotar. `time` va de 0 a 1. */
export function glide(from: number, to: number, speed: number, seconds: number, time: number): number {
  const way = to - from
  // más de tres veces la distancia y se pasaría de largo
  const start = Math.sign(way) * clamp(speed * seconds * Math.sign(way), 0, 3 * Math.abs(way))
  const t = clamp(time, 0, 1)
  return from + way * t * t * (3 - 2 * t) + start * t * (1 - t) ** 2
}
