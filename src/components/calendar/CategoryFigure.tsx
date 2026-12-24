import { memo, useEffect, useRef } from "react"
import { useTheater } from "@/components/avatars/theater"
import { categoryOf, type CategoryId } from "@/lib/calendar/eventCategory"
import { FIGURE_OF } from "@/lib/calendar/figures"

/** La figurita 3D de una categoría. Es decorativa; sin 3D queda el icono. */
export const CategoryFigure = memo(function CategoryFigure({ category }: { category: CategoryId }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const { portraits } = useTheater()
  const { icon: Icon, color } = categoryOf(category)

  useEffect(() => portraits?.figure(canvas.current!, FIGURE_OF[category].figure), [portraits, category])

  return (
    <span className="avatar-portrait cal-figure" aria-hidden>
      <span className="avatar-portrait__initial" style={{ color }}>
        <Icon />
      </span>
      <canvas ref={canvas} width={176} height={176} />
    </span>
  )
})
