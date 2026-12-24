/** Deja abrir la sorpresa del día desde cualquier pantalla: vive fuera de ellas, a nivel de la app. */

const requests = new EventTarget()

export const openSurprise = (): void => void requests.dispatchEvent(new Event("open"))

export function onSurpriseRequested(open: () => void): () => void {
  requests.addEventListener("open", open)
  return () => requests.removeEventListener("open", open)
}
