import { useEffect, useRef, useState, type RefObject } from "react"
import type { Look } from "@/lib/avatars/look"
import { hasFilters, NO_FILTERS, type LetterFilters } from "@/lib/diary/letters"
import { CloseIcon } from "./icons"
import { MoodFace } from "./MoodFace"

interface Props {
  panel: RefObject<HTMLElement>
  filters: LetterFilters
  onChange(filters: LetterFilters): void
  /** los que aparecen en las cartas, del más al menos usado */
  moods: string[]
  look: Look
  today: string
  onClose(): void
  onWatch(element: Element): void
}

/** El buscador: escondido hasta que se pide. La página sigue viva detrás. */
export function LetterSearch({ panel, filters, onChange, moods, look, today, onClose, onWatch }: Props) {
  const field = useRef<HTMLInputElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)
  const { typing, lift } = useKeyboardSpace()

  useEffect(() => {
    // en el teléfono, enfocar el campo abriría el teclado y taparía las cartas
    const target = matchMedia("(pointer: coarse)").matches ? closeButton.current : field.current
    target?.focus({ preventScroll: true })
  }, [])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose()
    addEventListener("keydown", onKey)
    return () => removeEventListener("keydown", onKey)
  }, [onClose])

  return (
    <section
      ref={panel}
      id="letter-search"
      className="letter-search"
      aria-labelledby="letter-search-title"
      data-typing={typing || undefined}
      style={lift ? { bottom: lift } : undefined}
      onFocus={() => onWatch(field.current!)}
    >
      <header>
        <h2 id="letter-search-title">Buscar</h2>
        <button ref={closeButton} type="button" className="diary-round" aria-label="Cerrar la búsqueda" onClick={onClose}>
          <CloseIcon />
        </button>
      </header>
      <label className="diary-label" htmlFor="letter-search-text">
        Una palabra de la carta
      </label>
      <input
        ref={field}
        id="letter-search-text"
        className="diary-field"
        type="search"
        autoComplete="off"
        enterKeyHint="search"
        value={filters.text}
        onChange={(event) => onChange({ ...filters, text: event.target.value })}
      />
      {moods.length > 0 && (
        <div className="letter-search__extra">
          <p className="diary-label" id="letter-search-mood">
            Cómo se sentía
          </p>
          <div className="mood-strip" role="group" aria-labelledby="letter-search-mood">
            {moods.map((mood) => (
              <button
                key={mood}
                type="button"
                className="mood-option"
                aria-pressed={filters.mood === mood}
                onClick={() => onChange({ ...filters, mood: filters.mood === mood ? "" : mood })}
              >
                <MoodFace mood={mood} look={look} />
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="letter-search__extra diary-pair">
        <div>
          <label className="diary-label" htmlFor="letter-search-day">
            Un día
          </label>
          <input
            id="letter-search-day"
            className="diary-field"
            type="date"
            max={today}
            value={filters.day}
            onChange={(event) => onChange({ ...filters, day: event.target.value })}
          />
        </div>
        <button type="button" className="diary-quiet" disabled={!hasFilters(filters)} onClick={() => onChange(NO_FILTERS)}>
          Quitar filtros
        </button>
      </div>
    </section>
  )
}

/** Con el teclado del teléfono abierto queda poco espacio: el panel sube y deja solo el campo. */
function useKeyboardSpace() {
  const [lift, setLift] = useState(0)
  useEffect(() => {
    const view = window.visualViewport
    if (!view) return
    const measure = () => setLift(innerWidth < 820 ? Math.max(0, Math.round(innerHeight - view.height - view.offsetTop)) : 0)
    view.addEventListener("resize", measure)
    return () => view.removeEventListener("resize", measure)
  }, [])
  const typing = lift > 120
  return { typing, lift: typing ? lift : 0 }
}
