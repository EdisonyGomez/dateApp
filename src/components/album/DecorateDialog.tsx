import { useCallback, useState } from "react"
import { Trash2 } from "lucide-react"
import { drawFramedPhoto } from "@/lib/album/art/frames"
import type { Ctx, Picture } from "@/lib/album/art/shapes"
import { drawSticker } from "@/lib/album/art/stickers"
import { CAPTION_MAX, FRAMES, STICKERS, type AlbumPhoto, type Frame, type Sticker } from "@/lib/album/types"
import { useTexts } from "@/hooks/useLanguage"
import { albumWords } from "@/lib/album/texts"
import type { PhotoChange } from "@/lib/album/supabaseAlbum"
import { todayKey } from "@/lib/date"
import { AlbumDialog } from "./AlbumDialog"
import { Choices } from "./Choices"
import { Drawing } from "./Drawing"
import { albumTexts } from "./texts"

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
  const t = useTexts(albumTexts)
  const words = useTexts(albumWords)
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
    <AlbumDialog title={t.decorateTitle} busy={busy} onClosed={onClosed}>
      {(close) => (
        <form
          className="album-dialog__body album-split"
          onSubmit={(event) => {
            event.preventDefault()
            void run(() => onSave({ ...draft, caption }, asCover), t.saveFailed, close)
          }}
        >
          <div className="album-preview album-cloth">
            <div>
              <Drawing width={PREVIEW} height={PREVIEW} draw={drawPreview} />
              {fullPhotoUrl && (
                <a href={fullPhotoUrl} target="_blank" rel="noreferrer">
                  {t.fullPhoto}
                </a>
              )}
            </div>
          </div>

          <div className="album-form">
            <label className="album-field">
              {t.caption}
              <input
                type="text"
                value={draft.caption}
                maxLength={CAPTION_MAX}
                placeholder={t.captionHint}
                autoComplete="off"
                onChange={(event) => set({ caption: event.target.value })}
              />
            </label>
            <Choices
              legend={t.frame}
              value={draft.frame}
              onChange={(value) => set({ frame: value })}
              options={FRAMES.map((value) => ({ value, label: words.frames[value], art: <FrameSample frame={value} photo={photo} picture={picture} /> }))}
            />
            <Choices<Sticker | null>
              legend={t.sticker}
              value={draft.sticker}
              onChange={(value) => set({ sticker: value })}
              options={[null, ...STICKERS].map((value) => ({ value, label: value ? words.stickers[value] : t.noSticker, art: <StickerSample sticker={value} /> }))}
            />
            <label className="album-field">
              {t.date}
              <input type="date" required value={draft.takenOn} max={todayKey()} onChange={(event) => set({ takenOn: event.target.value })} />
              <small>{t.dateHint}</small>
            </label>
            <label className="album-check">
              <input type="checkbox" checked={asCover} onChange={(event) => setAsCover(event.target.checked)} />
              {t.useAsCover}
            </label>

            {onTakeOut &&
              (asking ? (
                <div className="album-ask" role="alert">
                  <p>{t.takeOutWarning}</p>
                  <button type="button" className="album-danger" disabled={busy} onClick={() => run(onTakeOut, t.takeOutFailed, close)}>
                    {t.takeOutConfirm}
                  </button>
                  <button type="button" className="album-quiet" autoFocus disabled={busy} onClick={() => setAsking(false)}>
                    {t.takeOutCancel}
                  </button>
                </div>
              ) : (
                <button type="button" className="album-quiet album-take-out" autoFocus={asking === false} onClick={() => setAsking(true)}>
                  <Trash2 aria-hidden /> {t.takeOut}
                </button>
              ))}
          </div>

          <footer className="album-dialog__end">
            {problem && <p role="alert">{problem}</p>}
            <button type="submit" className="album-cta" disabled={busy}>
              {busy ? t.saving : t.save}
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
