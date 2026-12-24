import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react"
import { Link } from "react-router-dom"
import { toast } from "sonner"
import { useTheater } from "@/components/avatars/theater"
import { HandwritingPad } from "@/components/HandwritingPad"
import { PhotoCapture } from "@/components/PhotoCapture"
import { useCouple } from "@/hooks/useCouple"
import { usePhotoUrls } from "@/hooks/usePhotoUrls"
import { deskPlacement } from "@/lib/avatars/placement"
import { missingText, sheetToPhoto, strayPhotos, toLetterFields } from "@/lib/diary/draft"
import type { Letter } from "@/lib/diary/letters"
import { COMMON_MOODS, feelingOf, moodLabel, writableMoods } from "@/lib/diary/moods"
import { pathTo } from "@/lib/diary/views"
import { SupabaseService } from "@/lib/SupabaseService"
import { CameraIcon, CloseIcon, PhotoIcon } from "./icons"
import { MoodFace } from "./MoodFace"
import type { OpenDraft } from "./useDrafts"
import { useSky } from "./useSky"
import { SETTLE_MS, viewNow } from "./useStaging"

interface Props {
  /** la carta que se cambia; null = una nueva */
  letter: Letter | null
  open: OpenDraft
  today: string
  onSave(fields: ReturnType<typeof toLetterFields>): Promise<void>
  onOverScene(over: boolean): void
}

export function Composer({ letter, open, today, onSave, onOverScene }: Props) {
  const { draft, started, change, discard } = open
  const { troupe, status } = useTheater()
  const { me } = useCouple()
  const sheet = useRef<HTMLFormElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const text = useRef<HTMLTextAreaElement>(null)
  const problem = useRef<HTMLParagraphElement>(null)
  const [allMoods, setAllMoods] = useState(false)
  const [showMissing, setShowMissing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState("")
  const [camera, setCamera] = useState(false)

  const isMissing = showMissing && missingText(draft)
  const moods = allMoods ? writableMoods(draft.mood) : [...new Set([...COMMON_MOODS, draft.mood])]

  useSky(() => 8, onOverScene)
  useEffect(() => heading.current!.focus({ preventScroll: true }), [])

  /* ───────── los avatares se sientan en el borde de la hoja ───────── */

  useEffect(() => {
    if (status !== "ready") return
    const sit = () => troupe.place("escritorio", deskPlacement(sheet.current!.getBoundingClientRect(), viewNow()))
    sit()
    let timer = 0
    // al bajar por la hoja se paran a los lados, si hay sitio
    const soon = () => {
      clearTimeout(timer)
      timer = window.setTimeout(sit, SETTLE_MS)
    }
    addEventListener("resize", sit)
    addEventListener("scroll", soon, { passive: true })
    return () => {
      clearTimeout(timer)
      removeEventListener("resize", sit)
      removeEventListener("scroll", soon)
    }
  }, [troupe, status])

  const chooseMood = (mood: string) => {
    change({ mood })
    const feeling = feelingOf(mood)
    troupe.act("me", feeling)
    troupe.act("partner", ["triste", "cansado", "estresado", "asustado", "enfermo"].includes(feeling) ? "triste" : "enamorado")
    troupe.say("me", moodLabel(mood), 1.6)
  }

  /* ───────── fotos ───────── */

  const addPhotos = async ({ target }: ChangeEvent<HTMLInputElement>) => {
    const files = [...(target.files ?? [])]
    target.value = "" // permite volver a elegir el mismo archivo
    const errors: unknown[] = []
    // de una en una: descomprimir varias fotos de cámara a la vez agota la memoria del teléfono
    for (const [i, file] of files.entries()) {
      setUploading(files.length > 1 ? `Subiendo ${i + 1} de ${files.length}…` : "Subiendo la foto…")
      try {
        const path = await SupabaseService.uploadPhoto(file, me.id)
        change(({ photos }) => ({ photos: [...photos, path] }))
      } catch (error) {
        errors.push(error)
      }
    }
    setUploading("")
    if (errors.length === 0) return
    console.error("No se subieron todas las fotos:", errors)
    toast.error(errors.length === 1 ? "Una foto no se pudo subir" : `${errors.length} fotos no se pudieron subir`, {
      description: errors[0] instanceof Error ? errors[0].message : "Revisa tu conexión e inténtalo de nuevo.",
    })
  }

  const removePhoto = (photo: string) => {
    change(({ photos }) => ({ photos: photos.filter((other) => other !== photo) }))
    void SupabaseService.removePhotos(strayPhotos({ photos: [photo] }, letter))
  }

  const startOver = () => {
    void SupabaseService.removePhotos(strayPhotos(draft, letter))
    discard()
    setShowMissing(false)
    heading.current!.focus()
  }

  /* ───────── guardar ───────── */

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (saving) return
    if (missingText(draft)) {
      setShowMissing(true)
      troupe.act("me", "sorpresa")
      if (draft.mode === "texto") text.current!.focus()
      else problem.current!.scrollIntoView({ block: "center" })
      return
    }
    setSaving(true)
    try {
      await onSave(toLetterFields(draft))
    } catch (error) {
      console.error("No se pudo guardar la carta:", error)
      toast.error("No se pudo guardar", { description: "Lo que escribiste sigue aquí. Revisa tu conexión y vuelve a intentar." })
      setSaving(false)
    }
  }

  return (
    <div className="composer">
      <form
        ref={sheet}
        className="composer-sheet"
        noValidate
        aria-labelledby="composer-title"
        onSubmit={(event) => void submit(event)}
        onFocus={({ target }) => troupe.watch(target.matches("[type=radio]") ? null : target)}
      >
        <h1 ref={heading} id="composer-title" tabIndex={-1}>
          {letter ? "Cambiar la carta" : "Una carta para hoy"}
        </h1>

        <fieldset>
          <legend className="diary-label">¿Cómo te sientes?</legend>
          <div className="mood-grid" data-all={allMoods || undefined}>
            {moods.map((mood) => (
              <label key={mood} className="mood-option">
                <input type="radio" name="mood" value={mood} checked={draft.mood === mood} onChange={() => chooseMood(mood)} />
                <MoodFace mood={mood} look={me.look} />
              </label>
            ))}
          </div>
          <button type="button" className="diary-link" aria-expanded={allMoods} onClick={() => setAllMoods(!allMoods)}>
            {allMoods ? "Ver solo los más usados" : "Ver todos los ánimos"}
          </button>
        </fieldset>

        <div>
          <label className="diary-label" htmlFor="letter-title">
            Título
          </label>
          <input
            id="letter-title"
            className="diary-field"
            maxLength={120}
            autoComplete="off"
            value={draft.title}
            onChange={(event) => change({ title: event.target.value })}
          />
        </div>

        <div>
          <div className="composer-mode">
            <label className="diary-label" htmlFor={draft.mode === "texto" ? "letter-text" : undefined}>
              Cuéntalo como quieras
            </label>
            <div className="diary-switch" role="group" aria-label="Forma de escribir">
              <button type="button" aria-pressed={draft.mode === "texto"} onClick={() => change({ mode: "texto" })}>
                Con teclado
              </button>
              <button type="button" aria-pressed={draft.mode === "mano"} onClick={() => change({ mode: "mano" })}>
                A mano
              </button>
            </div>
          </div>
          {draft.mode === "texto" ? (
            <textarea
              ref={text}
              id="letter-text"
              className="diary-field composer-text"
              rows={8}
              value={draft.text}
              aria-invalid={isMissing || undefined}
              aria-describedby={isMissing ? "letter-problem" : undefined}
              onChange={(event) => {
                change({ text: event.target.value })
                troupe.typing()
              }}
            />
          ) : (
            <HandwrittenSheet onDraw={(drawing) => change({ drawing })} onLeave={() => change(sheetToPhoto)} />
          )}
          {isMissing && (
            <p ref={problem} id="letter-problem" className="diary-error" role="alert">
              {draft.mode === "texto"
                ? "Escribe al menos una frase para guardar la carta."
                : "Dibuja o escribe algo en la hoja para guardarla."}
            </p>
          )}
        </div>

        <div>
          <div className="composer-photos">
            <label className="diary-quiet" aria-disabled={!!uploading || undefined}>
              <input type="file" accept="image/*" multiple disabled={!!uploading} onChange={(event) => void addPhotos(event)} />
              <PhotoIcon />
              {uploading || "Agregar fotos"}
            </label>
            <button type="button" className="diary-quiet" disabled={!!uploading} onClick={() => setCamera(true)}>
              <CameraIcon />
              Tomar foto
            </button>
          </div>
          <p className="sr-only" role="status">
            {uploading}
          </p>
          <AttachedPhotos photos={draft.photos} onRemove={removePhoto} />
        </div>

        <div className="diary-pair">
          <div>
            <label className="diary-label" htmlFor="letter-day">
              Día
            </label>
            <input
              id="letter-day"
              className="diary-field"
              type="date"
              value={draft.date}
              onChange={(event) => event.target.value && change({ date: event.target.value })}
            />
          </div>
          <label className="composer-private">
            <input type="checkbox" checked={draft.isPrivate} onChange={(event) => change({ isPrivate: event.target.checked })} />
            Solo para mí
          </label>
        </div>

        <div className="diary-actions">
          <button type="submit" className="diary-main" disabled={!!uploading} aria-busy={saving}>
            {saving ? "Guardando…" : letter ? "Guardar cambios" : "Guardar carta"}
          </button>
          <Link className="diary-quiet" to={pathTo("diary")}>
            Volver al diario
          </Link>
          {started && (
            <button type="button" className="diary-link" disabled={!!uploading || saving} onClick={startOver}>
              {letter ? "Deshacer mis cambios" : "Empezar de cero"}
            </button>
          )}
        </div>
        {!letter && started && (
          <p className="composer-note">Si vuelves sin guardar, el borrador te espera mientras la app siga abierta.</p>
        )}
      </form>

      <PhotoCapture
        userId={me.id}
        isOpen={camera}
        onClose={() => setCamera(false)}
        onPhotoCapture={(path) => change(({ photos }) => ({ photos: [...photos, path] }))}
      />
    </div>
  )
}

/** La hoja empieza en blanco cada vez que aparece: al irse, entrega lo que tenía. */
function HandwrittenSheet({ onDraw, onLeave }: { onDraw(drawing: string): void; onLeave(): void }) {
  const leave = useRef(onLeave)
  leave.current = onLeave
  useEffect(() => () => leave.current(), [])
  return <HandwritingPad onChange={onDraw} />
}

function AttachedPhotos({ photos, onRemove }: { photos: string[]; onRemove(photo: string): void }) {
  const urls = usePhotoUrls(photos)
  if (photos.length === 0) return null
  return (
    <ul className="composer-attached">
      {photos.map((photo, i) => {
        const name = photo.startsWith("data:") ? "Hoja escrita a mano" : `Foto ${i + 1}`
        return (
          <li key={photo.slice(-80) + i}>
            {urls[i] && <img src={urls[i]} alt={name} />}
            <button
              type="button"
              className="diary-round"
              aria-label={`Quitar ${name.toLowerCase()}`}
              onClick={() => onRemove(photo)}
            >
              <CloseIcon />
            </button>
          </li>
        )
      })}
    </ul>
  )
}
