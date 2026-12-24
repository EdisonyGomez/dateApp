import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { DISPLAY_FONT, HAND_FONT } from "@/lib/album/art/palette"
import type { BookController } from "@/lib/album/bookController"
import { roomBeside, showsSpread, type Room } from "@/lib/album/framing"
import { canGoNext, positionLabel, visiblePages } from "@/lib/album/navigation"
import { photoAt } from "@/lib/album/pages"
import type { AlbumPhoto } from "@/lib/album/types"
import type { BookEvents, BookFactory, BookSource, MountedBook } from "@/lib/album/view/book"
import { createFlatBook } from "@/lib/album/view/flatBook"
import { describePhoto } from "@/lib/album/words"
import { useLanguage, useTexts } from "@/hooks/useLanguage"
import { useDeviceTier, type DeviceTier } from "@/lib/useDeviceTier"
import { albumTexts } from "./texts"

interface Props {
  book: BookController
  source: BookSource
  onPhoto(photo: AlbumPhoto): void
  onAdd(): void
  /** botones del álbum; van al lado o debajo, según el espacio */
  children: ReactNode
}

const FONT_TIMEOUT_MS = 3000

/** Los lienzos no esperan a las letras: hay que tenerlas antes de dibujar. */
const fontsReady = () =>
  Promise.race([
    Promise.all([document.fonts.load(`400 90px ${DISPLAY_FONT}`), document.fonts.load(`600 40px ${HAND_FONT}`, "á")]).catch(() => undefined),
    new Promise((resolve) => setTimeout(resolve, FONT_TIMEOUT_MS)),
  ])

/** El 3D se descarga solo si el equipo lo va a usar. */
const chooseBook = async (tier: DeviceTier, no3D: boolean): Promise<BookFactory> => {
  if (tier !== "full" || no3D) return createFlatBook(tier !== "reduced")
  return (await import("@/lib/album/view/three/book3d")).createBook3D
}

/** La mesa con el álbum encima y sus controles. */
export function BookStage({ book, source, onPhoto, onAdd, children }: Props) {
  const state = useSyncExternalStore(book.subscribe, () => book.state)
  const tier = useDeviceTier()
  const t = useTexts(albumTexts)
  const language = useLanguage()
  const host = useRef<HTMLDivElement>(null)
  const [no3D, setNo3D] = useState(false)
  const [ready, setReady] = useState(false)
  const [room, setRoom] = useState<Room>("nothing")

  const onTap = useCallback<BookEvents["onTap"]>(
    (hit, side) => {
      const { revealing, position, pages } = book.state
      if (revealing) return book.skipReveal()
      if (!position.open) return book.next()
      const photo = hit && photoAt(pages[hit.page], hit.u, hit.v)
      if (photo) return onPhoto(photo)
      if (hit && pages[hit.page].kind === "next") return onAdd()
      if (side === "left") book.previous()
      else book.next()
    },
    [book, onAdd, onPhoto],
  )

  // la vista vive más que un render: los eventos se leen siempre de aquí
  const latest = useRef(onTap)
  useEffect(() => {
    latest.current = onTap
  }, [onTap])

  useEffect(() => {
    const element = host.current
    if (!element) return
    let view: MountedBook | null = null
    let cancelled = false
    const size = () => ({ width: element.clientWidth, height: element.clientHeight })
    const fit = () => {
      if (!view || !element.clientHeight) return
      setRoom(roomBeside(size()))
      view.resize(size())
      book.setSpread(showsSpread(size()))
    }
    const observer = new ResizeObserver(fit)

    const mount = async () => {
      const [createBook] = await Promise.all([chooseBook(tier, no3D), fontsReady()])
      if (cancelled) return
      view = createBook(element, source, {
        onTap: (hit, side) => latest.current(hit, side),
        onSwipe: (direction) => book[direction](),
        onFailure: () => setNo3D(true),
      })
      fit()
      book.attach(view, showsSpread(size()))
      observer.observe(element)
      setReady(true)
    }
    mount().catch((error) => {
      if (cancelled) return
      console.error("El álbum 3D no pudo abrirse, se usa la versión plana:", error)
      setNo3D(true)
    })

    return () => {
      cancelled = true
      observer.disconnect()
      book.detach()
      view?.dispose()
      setReady(false)
    }
  }, [book, no3D, source, tier])

  const shape = { pages: state.pages.length, spread: state.spread }
  const onKeyDown = (event: KeyboardEvent) => {
    if (state.revealing && ["Enter", " ", "Escape"].includes(event.key)) book.skipReveal()
    else if (event.key === "ArrowRight" || (event.key === "Enter" && !state.position.open)) book.next()
    else if (event.key === "ArrowLeft") book.previous()
    else return
    event.preventDefault()
  }
  const inSight = visiblePages(state.position, shape).flatMap((index) => {
    const page = state.pages[index]
    return page?.kind === "photos" ? page.photos : []
  })

  return (
    <div className="album-book" data-beside={room}>
      <div
        ref={host}
        className="album-stage"
        role="group"
        tabIndex={0}
        aria-label={t.book}
        aria-busy={!ready}
        onKeyDown={onKeyDown}
      >
        {!ready && <p className="album-loading">{t.preparing}</p>}
      </div>

      <button
        type="button"
        className="album-round album-previous"
        aria-label={state.position.page === 0 ? t.close : t.previousPage}
        disabled={!state.position.open || state.revealing}
        onClick={book.previous}
      >
        <ChevronLeft aria-hidden />
      </button>
      <output className="album-where" aria-live="polite">
        {state.revealing ? t.tapToSkip : positionLabel(state.position, shape, language)}
      </output>
      <button
        type="button"
        className="album-round album-next"
        aria-label={state.position.open ? t.nextPage : t.open}
        disabled={!canGoNext(state.position, shape) || state.revealing}
        onClick={book.next}
      >
        <ChevronRight aria-hidden />
      </button>
      <div className="album-actions">{children}</div>

      {/* lo que se ve en el lienzo, al alcance del teclado y del lector de pantalla */}
      {inSight.length > 0 && !state.revealing && (
        <ul className="album-in-sight" aria-label={t.onThesePages}>
          {inSight.map((photo) => (
            <li key={photo.id}>
              <button type="button" onClick={() => onPhoto(photo)}>
                {t.decorate(describePhoto(photo, language))}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
