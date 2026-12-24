import { useEffect, useState } from "react"
import { X } from "lucide-react"
import { useLanguage, useTexts } from "@/hooks/useLanguage"
import { preparePhoto } from "@/lib/album/preparePhoto"
import { BATCH_MAX, CAPTION_MAX } from "@/lib/album/types"
import type { PhotoDraft } from "@/lib/album/usecases"
import { albumWords } from "@/lib/album/texts"
import { unpastedNotice } from "@/lib/album/words"
import { todayKey } from "@/lib/date"
import { AlbumDialog } from "./AlbumDialog"
import { albumTexts } from "./texts"

interface Props {
  files: File[]
  /** devuelve las que no se pudieron subir */
  onPaste(drafts: PhotoDraft[], onProgress: (done: number) => void): Promise<PhotoDraft[]>
  onClosed(): void
}

type Row = PhotoDraft & { preview: string }

/** La bandeja: se revisan las fotos elegidas antes de pegarlas. */
export function PasteDialog({ files, onPaste, onClosed }: Props) {
  const chosen = files.slice(0, BATCH_MAX)
  const t = useTexts(albumTexts)
  const language = useLanguage()
  const [rows, setRows] = useState<Row[]>([])
  const [preparing, setPreparing] = useState(true)
  const [unreadable, setUnreadable] = useState<string[]>([])
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null)
  const [problem, setProblem] = useState("")

  useEffect(() => {
    let cancelled = false
    const previews: string[] = []
    const prepareAll = async () => {
      // de a una: varias fotos de 12 megapíxeles a la vez agotan la memoria de un celular
      for (const file of files.slice(0, BATCH_MAX)) {
        if (cancelled) return
        try {
          const prepared = await preparePhoto(file)
          if (cancelled) return
          const preview = URL.createObjectURL(prepared.thumb)
          previews.push(preview)
          setRows((current) => [...current, { ...prepared, key: preview, caption: "", preview }])
        } catch (error) {
          console.error("Foto ilegible:", error)
          if (!cancelled) setUnreadable((current) => [...current, file.name])
        }
      }
      if (!cancelled) setPreparing(false)
    }
    setRows([])
    setUnreadable([])
    setPreparing(true)
    void prepareAll()
    return () => {
      cancelled = true
      previews.forEach((url) => URL.revokeObjectURL(url))
    }
  }, [files])

  const change = (key: string, edit: Partial<Row>) => setRows((current) => current.map((row) => (row.key === key ? { ...row, ...edit } : row)))
  const waiting = chosen.length - rows.length - unreadable.length

  const paste = async (close: () => void) => {
    setProblem("")
    setProgress({ done: 0, total: rows.length })
    try {
      const failed = await onPaste(rows, (done) => setProgress({ done, total: rows.length }))
      if (failed.length === 0) return close()
      const keys = new Set(failed.map((draft) => draft.key))
      setRows((current) => current.filter((row) => keys.has(row.key)))
      setProblem(unpastedNotice(failed.length, rows.length - failed.length, language))
    } catch (error) {
      console.error("No se pudieron pegar las fotos:", error)
      setProblem(unpastedNotice(rows.length, 0, language))
    }
    setProgress(null)
  }

  return (
    <AlbumDialog title={t.pastePhotos} busy={progress !== null} onClosed={onClosed}>
      {(close) => (
        <form
          className="album-dialog__body"
          onSubmit={(event) => {
            event.preventDefault()
            void paste(close)
          }}
        >
          <div className="album-tray">
            {files.length > BATCH_MAX && (
              <p className="album-note">
                {t.batchLimit(BATCH_MAX)}
              </p>
            )}
            {unreadable.length > 0 && (
              <p className="album-note" role="alert">
                {albumWords[language].unreadable(unreadable)}
              </p>
            )}
            <ul>
              {rows.map((row, index) => (
                <li key={row.key} className="album-row">
                  <img src={row.preview} alt={t.photo(index + 1)} />
                  <label className="album-field">
                    {t.caption}
                    <input
                      type="text"
                      value={row.caption}
                      maxLength={CAPTION_MAX}
                      placeholder={t.optional}
                      autoComplete="off"
                      disabled={progress !== null}
                      onChange={(event) => change(row.key, { caption: event.target.value })}
                    />
                  </label>
                  <label className="album-field">
                    {t.date}
                    <input
                      type="date"
                      required
                      value={row.takenOn}
                      max={todayKey()}
                      disabled={progress !== null}
                      onChange={(event) => change(row.key, { takenOn: event.target.value })}
                    />
                  </label>
                  <button
                    type="button"
                    className="album-round album-round--small"
                    aria-label={t.skipPhoto(index + 1)}
                    disabled={progress !== null}
                    onClick={() => setRows((current) => current.filter(({ key }) => key !== row.key))}
                  >
                    <X aria-hidden />
                  </button>
                </li>
              ))}
              {preparing && Array.from({ length: Math.max(0, waiting) }, (_, i) => <li key={i} className="album-row album-row--waiting" aria-hidden />)}
            </ul>
            {!preparing && rows.length === 0 && <p className="album-note">{t.nothingLeft}</p>}
          </div>
          <footer className="album-dialog__end">
            {problem && <p role="alert">{problem}</p>}
            {progress && <progress value={progress.done} max={progress.total} aria-label={t.uploaded} />}
            <button type="submit" className="album-cta" disabled={preparing || progress !== null || rows.length === 0}>
              {progress ? t.pasting(Math.min(progress.done + 1, progress.total), progress.total) : preparing ? t.preparingPhotos : albumWords[language].paste(rows.length)}
            </button>
          </footer>
        </form>
      )}
    </AlbumDialog>
  )
}
