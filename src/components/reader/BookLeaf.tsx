import { forwardRef, useImperativeHandle, useRef, type CSSProperties, type ReactNode } from "react"
import { curl, facing } from "@/lib/reader/paper"

const STRIPS = 16

/** de canto recibe menos luz */
const dimAt = (angle: number) => (Math.sin(angle) * 0.24).toFixed(3)

export interface LeafHandle {
  pose(lift: number, page: number): void
}

interface Props {
  /** la tapa: no se dobla y sobresale de las páginas */
  stiff: boolean
  /** con una sola página a la vista, la hoja se desvanece al salir del libro */
  fades: boolean
  front: ReactNode
  back: ReactNode
}

/**
 * La hoja que se da vuelta, cortada en tiras. Son copias solo para la vista: lo
 * que se lee y se toca está en las páginas de abajo.
 */
export const BookLeaf = forwardRef<LeafHandle, Props>(function BookLeaf({ stiff, fades, front, back }, ref) {
  const root = useRef<HTMLDivElement>(null)
  const count = stiff ? 1 : STRIPS

  useImperativeHandle(
    ref,
    () => ({
      pose(lift, page) {
        const strips = root.current!.children
        // la última parte del giro queda fuera del libro cuando solo cabe una página
        const seen = fades ? Math.min(1, Math.max(0, (0.96 - lift) / 0.3)) : 1
        const paper = curl(lift, count, stiff)
        paper.forEach(({ x, z, angle }, i) => {
          const strip = strips[i] as HTMLElement
          strip.style.transform = `translate3d(${x * page}px,0,${z * page + 0.6}px) rotateY(${-angle}rad)`
          strip.style.setProperty("--dim-in", dimAt((angle + (paper[i - 1]?.angle ?? angle)) / 2))
          strip.style.setProperty("--dim-out", dimAt((angle + (paper[i + 1]?.angle ?? angle)) / 2))
          strip.style.setProperty("--seen", seen.toFixed(3))
          // `backface-visibility` no basta: en Safari la cara de atrás asoma por los bordes
          strip.dataset.facing = facing(angle)
        })
      },
    }),
    [count, stiff, fades],
  )

  return (
    <div ref={root} className="book-leaf" data-stiff={stiff || undefined} aria-hidden style={{ "--strips": count } as CSSProperties}>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="book-strip" style={{ "--i": i } as CSSProperties}>
          <div className="book-face">
            <div className="book-slip">{front}</div>
          </div>
          <div className="book-face" data-back>
            <div className="book-slip">{back}</div>
          </div>
        </div>
      ))}
    </div>
  )
})
