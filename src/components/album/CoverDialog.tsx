import { useCallback, useState, type CSSProperties } from "react"
import { flatCoverCanvas } from "@/lib/album/art/pageArt"
import { COVERS } from "@/lib/album/art/palette"
import { withShadow, type Ctx, type Picture } from "@/lib/album/art/shapes"
import { COVER_COLORS, TITLE_MAX, type Album, type CoverColor } from "@/lib/album/types"
import type { AlbumChange } from "@/lib/album/supabaseAlbum"
import { AlbumDialog } from "./AlbumDialog"
import { Choices } from "./Choices"
import { Drawing } from "./Drawing"

interface Props {
  album: Album
  picture: Picture | undefined
  onSave(change: AlbumChange): Promise<void>
  onClosed(): void
}

const [WIDTH, HEIGHT, EDGE] = [492, 660, 28]

export function CoverDialog({ album, picture, onSave, onClosed }: Props) {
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
      setProblem("No se pudo guardar. Revisa tu conexión e inténtalo de nuevo.")
      setBusy(false)
    }
  }

  return (
    <AlbumDialog title="Cambiar la tapa" busy={busy} onClosed={onClosed}>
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
              Nombre
              <input type="text" required pattern=".*\S.*" title="Escribe un nombre" value={title} maxLength={TITLE_MAX} autoComplete="off" onChange={(event) => setTitle(event.target.value)} />
            </label>
            <Choices<CoverColor>
              legend="Color"
              className="album-choices--colors"
              value={color}
              onChange={setColor}
              options={COVER_COLORS.map((value) => ({ value, label: COVERS[value].label, art: <i style={{ background: COVERS[value].base }} /> }))}
            />
            <p className="album-note">Para cambiar la foto del corazón, toca una foto del álbum y elige “Usar esta foto en la tapa”.</p>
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
