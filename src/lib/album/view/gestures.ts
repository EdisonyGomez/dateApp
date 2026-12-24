/** Tocar y deslizar sobre el álbum, igual para las dos vistas. */

const SWIPE_DISTANCE = 32
const TAP_SLOP = 9

interface Gestures {
  onTap(clientX: number, clientY: number): void
  onSwipe(direction: "next" | "previous"): void
}

/** Devuelve la función que los desconecta. */
export function listenGestures(element: HTMLElement, { onTap, onSwipe }: Gestures): () => void {
  const controller = new AbortController()
  const { signal } = controller
  let start: { x: number; y: number } | null = null

  // el dedo en vertical sigue moviendo la pantalla; en horizontal, las páginas
  element.style.touchAction = "pan-y pinch-zoom"

  element.addEventListener("pointerdown", (event) => {
    start = event.isPrimary ? { x: event.clientX, y: event.clientY } : null
  }, { signal })
  element.addEventListener("pointercancel", () => (start = null), { signal })
  element.addEventListener("pointermove", (event) => {
    if (!start) return
    const [dx, dy] = [event.clientX - start.x, event.clientY - start.y]
    // la página sale con el dedo todavía apoyado: responde antes que esperando a soltar
    if (Math.abs(dx) < SWIPE_DISTANCE || Math.abs(dx) < Math.abs(dy) * 1.2) return
    start = null
    onSwipe(dx < 0 ? "next" : "previous")
  }, { signal })
  element.addEventListener("pointerup", (event) => {
    if (!start) return
    const moved = Math.hypot(event.clientX - start.x, event.clientY - start.y)
    start = null
    if (moved <= TAP_SLOP) onTap(event.clientX, event.clientY)
  }, { signal })

  return () => controller.abort()
}
