import { useEffect, useRef } from "react"

interface Props {
  title: string
  onAnswer(confirmed: boolean): void
}

/** Se abre al montarse. Escape, "atrás" y tocar afuera cuentan como conservarla. */
export function DeleteLetterDialog({ title, onAnswer }: Props) {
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
        <h1 id="delete-letter-title">¿Borrar “{title}”?</h1>
        <p id="delete-letter-note">Se quita del diario de los dos, con sus fotos, y no se puede recuperar.</p>
        <div className="diary-actions">
          <button className="diary-quiet" value="keep" autoFocus>
            Conservarla
          </button>
          <button className="diary-main" value="delete">
            Borrar carta
          </button>
        </div>
      </form>
    </dialog>
  )
}
