import { useEffect, useId, useRef, type ReactNode } from "react"
import { X } from "lucide-react"
import { useTexts } from "@/hooks/useLanguage"
import { albumTexts } from "./texts"

interface Props {
  title: string
  /** se llama cuando el diálogo ya se cerró */
  onClosed(): void
  /** mientras hay algo a medio guardar no se puede cerrar */
  busy?: boolean
  children: (close: () => void) => ReactNode
}

/** Diálogo del álbum: se abre al montarse y devuelve el foco a donde estaba. */
export function AlbumDialog({ title, onClosed, busy = false, children }: Props) {
  const t = useTexts(albumTexts)
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const close = () => dialog.current?.close()

  useEffect(() => {
    const element = dialog.current
    if (element && !element.open) element.showModal()
  }, [])

  return (
    <dialog
      ref={dialog}
      className="album-dialog"
      aria-labelledby={titleId}
      onClose={onClosed}
      onCancel={(event) => {
        // el selector de archivos también lanza "cancel" y burbujea hasta aquí
        if (busy && event.target === dialog.current) event.preventDefault()
      }}
    >
      <header className="album-dialog__top">
        <h1 id={titleId}>{title}</h1>
        <button type="button" className="album-round" aria-label={t.closeDialog} disabled={busy} onClick={close}>
          <X aria-hidden />
        </button>
      </header>
      {children(close)}
    </dialog>
  )
}
