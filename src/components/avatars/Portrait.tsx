import { memo, useEffect, useRef } from "react"
import type { Feeling } from "@/lib/avatars/engine/moves"
import type { Look } from "@/lib/avatars/look"
import { useTheater } from "./theater"

interface Props {
  look: Look
  /** tamaño del dibujo en píxeles; el tamaño en pantalla lo pone el CSS */
  width: number
  height: number
  feeling?: Feeling
  center?: number
  tall?: number
  yaw?: number
  /** lo que se ve mientras llega el retrato, o si el equipo no puede con el 3D */
  initial?: string
}

/** Foto de carné de un avatar. Es decorativa: el nombre va siempre en texto al lado. */
export const Portrait = memo(function Portrait({
  look,
  width,
  height,
  feeling,
  center = 1.4,
  tall = 1.62,
  yaw = -0.2,
  initial,
}: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const { portraits } = useTheater()

  useEffect(
    () => portraits?.shoot(canvas.current!, { look, feeling, frame: [center, tall], yaw }),
    [portraits, look, feeling, center, tall, yaw],
  )

  return (
    <span className="avatar-portrait" aria-hidden>
      {initial && <span className="avatar-portrait__initial">{initial.charAt(0)}</span>}
      <canvas ref={canvas} width={width} height={height} />
    </span>
  )
})
