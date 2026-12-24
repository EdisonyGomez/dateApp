import { useEffect, useRef, type ReactNode } from "react"
import { CloseIcon } from "@/components/diary/icons"
import { useTexts } from "@/hooks/useLanguage"
import { calendarTexts } from "./texts"

interface Props {
  /** id del título */
  labelledBy: string
  onClose(): void
  children: ReactNode
}

/** Se abre al montarse. Escape, "atrás" y tocar afuera la cierran; el foco vuelve a donde estaba. */
export function Dialog({ labelledBy, onClose, children }: Props) {
  const t = useTexts(calendarTexts)
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    if (!dialog.current!.open) dialog.current!.showModal()
  }, [])
  return (
    <dialog
      ref={dialog}
      className="diary-dialog cal-dialog"
      aria-labelledby={labelledBy}
      onClose={onClose}
      onClick={(event) => event.target === dialog.current && dialog.current.close()}
    >
      <form method="dialog">
        {children}
        <button className="diary-round cal-close" aria-label={t.close}>
          <CloseIcon />
        </button>
      </form>
    </dialog>
  )
}
