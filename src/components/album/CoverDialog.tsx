import { useCallback, useState, type CSSProperties } from "react"
import { flatCoverCanvas } from "@/lib/album/art/pageArt"
import { COVERS } from "@/lib/album/art/palette"
import { withShadow, type Ctx, type Picture } from "@/lib/album/art/shapes"
import { COVER_COLORS, TITLE_MAX, type Album, type CoverColor } from "@/lib/album/types"
import { useTexts } from "@/hooks/useLanguage"
import { albumWords } from "@/lib/album/texts"
import type { AlbumChange } from "@/lib/album/supabaseAlbum"
import { AlbumDialog } from "./AlbumDialog"
import { Choices } from "./Choices"
import { Drawing } from "./Drawing"
import { albumTexts } from "./texts"

interface Props {
  album: Album
  picture: Picture | undefined
  onSave(change: AlbumChange): Promise<void>
  onClosed(): void
}

const [WIDTH, HEIGHT, EDGE] = [492, 660, 28]

export function CoverDialog({ album, picture, onSave, onClosed }: Props) {
  const t = useTexts(albumTexts)
  const words = useTexts(albumWords)
  const [title, setTitle] = useState(album.title)
  const [color, setColor] = useState(album.coverColor)
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState("")

  const shown = title.trim() || " "
  const drawCover = useCallback(
    (g: Ctx) => {
      const cover = flatCoverCanvas({ style: COVERS[color], title: shown, image: picture })
      g.save()
      withShadow(g, () => {
        g.beginPath()
        g.roundRect(EDGE, EDGE, WIDTH, HEIGHT, 44)
        g.fillStyle = COVERS[color].base
        g.fill()
      })
      g.clip()
      g.drawImage(cover, EDGE, EDGE, WIDTH, HEIGHT)
      g.restore()
    },
    [color, picture, shown],
  )

  const save = async (close: () => void) => {
    setBusy(true)
    setProblem("")
    try {
      await onSave({ title: title.trim(), coverColor: color })
      close()
    } catch (error) {
      console.error("No se pudo guardar la tapa:", error)
      setProblem(t.saveFailed)
      setBusy(false)
    }
  }

  return (
    <AlbumDialog title={t.coverTitle} busy={busy} onClosed={onClosed}>
      {(close) => (
        <form
          className="album-dialog__body album-split"
          onSubmit={(event) => {
            event.preventDefault()
            void save(close)
          }}
        >
          <div className="album-preview album-cloth" style={{ "--cloth": COVERS[color].cloth } as CSSProperties}>
            <div>
              <Drawing width={WIDTH + 2 * EDGE} height={HEIGHT + 2 * EDGE} draw={drawCover} />
            </div>
          </div>
          <div className="album-form">
            <label className="album-field">
              {t.name}
              <input type="text" required pattern=".*\S.*" title={t.nameMissing} value={title} maxLength={TITLE_MAX} autoComplete="off" onChange={(event) => setTitle(event.target.value)} />
            </label>
            <Choices<CoverColor>
              legend={t.color}
              className="album-choices--colors"
              value={color}
              onChange={setColor}
              options={COVER_COLORS.map((value) => ({ value, label: words.covers[value], art: <i style={{ background: COVERS[value].base }} /> }))}
            />
            <p className="album-note">{t.coverPhotoHint}</p>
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
