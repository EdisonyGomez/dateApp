import { useEffect, useRef } from "react"
import { useTexts } from "@/hooks/useLanguage"
import { cardTexts } from "./texts"

interface Props {
  title: string
  onAnswer(confirmed: boolean): void
}

/** Se abre al montarse. Escape, "atrás" y tocar afuera cuentan como conservarla. */
export function DeleteLetterDialog({ title, onAnswer }: Props) {
  const t = useTexts(cardTexts)
  const dialog = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    if (!dialog.current!.open) dialog.current!.showModal()
  }, [])

  return (
    <dialog
      ref={dialog}
      className="diary-dialog"
      aria-labelledby="delete-letter-title"
      aria-describedby="delete-letter-note"
      onClose={(event) => onAnswer(event.currentTarget.returnValue === "delete")}
      onClick={(event) => event.target === dialog.current && dialog.current.close()}
    >
      <form method="dialog">
        <h1 id="delete-letter-title">{t.confirmDelete(title)}</h1>
        <p id="delete-letter-note">{t.deleteNote}</p>
        <div className="diary-actions">
          <button className="diary-quiet" value="keep" autoFocus>
            {t.keep}
          </button>
          <button className="diary-main" value="delete">
            {t.confirm}
          </button>
        </div>
      </form>
    </dialog>
  )
}
