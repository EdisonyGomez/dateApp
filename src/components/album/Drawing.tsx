import { useEffect, useRef } from "react"
import { contextOf, type Ctx } from "@/lib/album/art/shapes"

interface Props {
  width: number
  height: number
  className?: string
  /** debe cambiar cuando cambia el dibujo (useCallback) */
  draw(g: Ctx): void
}

/** Lienzo decorativo; el texto de al lado dice lo mismo. */
export function Drawing({ width, height, className, draw }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (!canvas.current) return
    const g = contextOf(canvas.current)
    g.clearRect(0, 0, width, height)
    draw(g)
  }, [draw, height, width])
  return <canvas ref={canvas} width={width} height={height} className={className} aria-hidden />
}
