import { useCallback, useState } from "react"
import { Trash2 } from "lucide-react"
import { drawFramedPhoto } from "@/lib/album/art/frames"
import { FRAME_LABELS, STICKER_LABELS } from "@/lib/album/art/palette"
import type { Ctx, Picture } from "@/lib/album/art/shapes"
import { drawSticker } from "@/lib/album/art/stickers"
import { CAPTION_MAX, FRAMES, STICKERS, type AlbumPhoto, type Frame, type Sticker } from "@/lib/album/types"
import type { PhotoChange } from "@/lib/album/supabaseAlbum"
import { todayKey } from "@/lib/date"
import { AlbumDialog } from "./AlbumDialog"
import { Choices } from "./Choices"
import { Drawing } from "./Drawing"

interface Props {
  photo: AlbumPhoto
  picture: Picture | undefined
  /** null si la subió la pareja: cada quien quita solo las suyas */
  onTakeOut: (() => Promise<void>) | null
  isCover: boolean
  fullPhotoUrl: string | undefined
  onSave(change: PhotoChange, asCover: boolean): Promise<void>
  onClosed(): void
}

const PREVIEW = 760

export function DecorateDialog({ photo, picture, onTakeOut, isCover, fullPhotoUrl, onSave, onClosed }: Props) {
  const [draft, setDraft] = useState<PhotoChange>(photo)
  const [asCover, setAsCover] = useState(isCover)
  /** null = nunca preguntó; false = dijo que la dejaba */
  const [asking, setAsking] = useState<boolean | null>(null)
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState("")
  const set = (change: Partial<PhotoChange>) => setDraft((current) => ({ ...current, ...change }))

  const caption = draft.caption.trim()
  const { frame, sticker } = draft
  const drawPreview = useCallback(
    (g: Ctx) => {
      const slot = { x: PREVIEW / 2, y: PREVIEW / 2, w: 620, h: 670, rot: -0.02 }
      drawFramedPhoto(g, { ...photo, caption, frame, sticker }, picture, slot)
    },
    [caption, frame, photo, picture, sticker],
  )

  const run = async (task: () => Promise<void>, failure: string, close: () => void) => {
    setBusy(true)
    setProblem("")
    try {
      await task()
      close()
    } catch (error) {
      console.error(failure, error)
      setProblem(failure)
      setBusy(false)
    }
  }

  return (
    <AlbumDialog title="Decorar la foto" busy={busy} onClosed={onClosed}>
      {(close) => (
        <form
          className="album-dialog__body album-split"
          onSubmit={(event) => {
            event.preventDefault()
            void run(() => onSave({ ...draft, caption }, asCover), "No se pudo guardar. Revisa tu conexión e inténtalo de nuevo.", close)
          }}
        >
          <div className="album-preview album-cloth">
            <div>
              <Drawing width={PREVIEW} height={PREVIEW} draw={drawPreview} />
              {fullPhotoUrl && (
                <a href={fullPhotoUrl} target="_blank" rel="noreferrer">
                  Ver la foto completa
                </a>
              )}
            </div>
          </div>

          <div className="album-form">
            <label className="album-field">
              Texto
              <input
                type="text"
                value={draft.caption}
                maxLength={CAPTION_MAX}
                placeholder="Algo que quieran recordar"
                autoComplete="off"
                onChange={(event) => set({ caption: event.target.value })}
              />
            </label>
            <Choices
              legend="Marco"
              value={draft.frame}
              onChange={(value) => set({ frame: value })}
              options={FRAMES.map((value) => ({ value, label: FRAME_LABELS[value], art: <FrameSample frame={value} photo={photo} picture={picture} /> }))}
            />
            <Choices<Sticker | null>
              legend="Sticker"
              value={draft.sticker}
              onChange={(value) => set({ sticker: value })}
              options={[null, ...STICKERS].map((value) => ({ value, label: value ? STICKER_LABELS[value] : "Ninguno", art: <StickerSample sticker={value} /> }))}
            />
            <label className="album-field">
              Fecha
              <input type="date" required value={draft.takenOn} max={todayKey()} onChange={(event) => set({ takenOn: event.target.value })} />
              <small>Las páginas van en orden de fecha.</small>
            </label>
            <label className="album-check">
              <input type="checkbox" checked={asCover} onChange={(event) => setAsCover(event.target.checked)} />
              Usar esta foto en la tapa
            </label>

            {onTakeOut &&
              (asking ? (
                <div className="album-ask" role="alert">
                  <p>Se quita del álbum de los dos y no se puede recuperar.</p>
                  <button type="button" className="album-danger" disabled={busy} onClick={() => run(onTakeOut, "No se pudo quitar. Inténtalo de nuevo.", close)}>
                    Quitar la foto
                  </button>
                  <button type="button" className="album-quiet" autoFocus disabled={busy} onClick={() => setAsking(false)}>
                    Dejarla
                  </button>
                </div>
              ) : (
                <button type="button" className="album-quiet album-take-out" autoFocus={asking === false} onClick={() => setAsking(true)}>
                  <Trash2 aria-hidden /> Quitar del álbum
                </button>
              ))}
          </div>

          <footer className="album-dialog__end">
            {problem && <p role="alert">{problem}</p>}
            <button type="submit" className="album-cta" disabled={busy}>
              {busy ? "Guardando…" : "Guardar"}
            </button>
          </footer>
        </form>
      )}
    </AlbumDialog>
  )
}

function FrameSample({ frame, photo, picture }: { frame: Frame; photo: AlbumPhoto; picture: Picture | undefined }) {
  const draw = useCallback(
    (g: Ctx) => drawFramedPhoto(g, { ...photo, frame, caption: "", sticker: null }, picture, { x: 100, y: 100, w: 164, h: 172, rot: 0 }),
    [frame, photo, picture],
  )
  return <Drawing width={200} height={200} draw={draw} />
}

function StickerSample({ sticker }: { sticker: Sticker | null }) {
  const draw = useCallback(
    (g: Ctx) => {
      if (sticker) return drawSticker(g, sticker, 60, 60, 92)
      g.strokeStyle = "#D98AA5"
      g.lineWidth = 6
      g.lineCap = "round"
      g.beginPath()
      g.arc(60, 60, 30, 0, Math.PI * 2)
      g.moveTo(39, 81)
      g.lineTo(81, 39)
      g.stroke()
    },
    [sticker],
  )
  return <Drawing width={120} height={120} draw={draw} />
}
