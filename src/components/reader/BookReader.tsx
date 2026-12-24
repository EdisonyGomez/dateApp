import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from "react"
import { ChevronLeft, ChevronRight, X } from "lucide-react"
import type { Person } from "@/hooks/useCouple"
import { useLanguage, useTexts } from "@/hooks/useLanguage"
import { isHandwritten, titleOf, type Letter } from "@/lib/diary/letters"
import { bookSize, lastSpread, lookAt, shownPages, spreadWith, type BookSize } from "@/lib/reader/binding"
import { bookOf, opensWithCapital, paginate, photoPlace, type TextPage } from "@/lib/reader/pages"
import { dragReach, edgeOf, liftFor, turnsOver, type Way } from "@/lib/reader/paper"
import { BookLeaf, type LeafHandle } from "./BookLeaf"
import { BookSide, type Book } from "./BookPages"
import { readerTexts } from "./texts"
import { useBookPhotos } from "./useBookPhotos"
import { useTurning } from "./useTurning"
import "./reader.css"

interface Props {
  letter: Letter
  author: Person
  isMine: boolean
  partnerName: string | undefined
  heart: boolean
  /** abre directo en esa foto en vez de empezar por la tapa */
  photo?: number
  onHeart(button: HTMLElement): void
  onClosed(): void
}

/** lo que se deja ver la tapa antes de abrirse sola */
const COVER_PAUSE = 650
const DRAG_STARTS = 6
/** qué parte de la página, desde el borde, levanta la hoja al pasar el ratón */
const CORNER = 0.16
const PEEK = 0.13

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches

/** Una carta leída como un libro: tapa de tela, páginas que se pasan con el dedo y un sello al final. */
export function BookReader({ letter, author, isMine, partnerName, heart, photo, onHeart, onClosed }: Props) {
  const t = useTexts(readerTexts)
  const language = useLanguage()
  const drawn = isHandwritten(letter)
  const text = drawn ? "" : letter.content
  const photos = useBookPhotos(letter.photos, drawn)
  const [size, setSize] = useState<BookSize | null>(null)
  const [texts, setTexts] = useState<TextPage[] | null>(null)

  const dialog = useRef<HTMLDialogElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const ruler = useRef<HTMLParagraphElement>(null)
  const spine = useRef<HTMLDivElement>(null)
  const leafRef = useRef<LeafHandle>(null)
  const casts = useRef<Record<"left" | "right", HTMLElement | null>>({ left: null, right: null })

  const pages = useMemo(() => bookOf(texts ?? [], photos), [texts, photos])
  const perView = size?.perView ?? 1
  const last = lastSpread(pages.length, perView)

  const paint = (leaf: number | null, lift: number) => {
    if (!size || !spine.current) return
    leafRef.current?.pose(lift, size.page)
    // cerrado se ve centrado y un poco recostado; al abrirse se corre para mostrar las dos páginas
    const open = leaf === 0 ? lift : 1
    const shift = perView === 1 ? -0.5 : (open - 1) / 2
    spine.current.style.transform = `translate(${shift * size.page}px,-50%) rotateX(${(1 - open) * 14}deg) rotateZ(${(open - 1) * 3}deg) scale(${0.92 + open * 0.08})`
    if (casts.current.right) casts.current.right.style.opacity = leaf === null ? "0" : `${0.5 * (1 - lift)}`
    if (casts.current.left) casts.current.left.style.opacity = leaf === null ? "0" : `${0.5 * Math.max(0, lift - 0.3)}`
  }
  const { spread, leaf, live, rest, hold, lift, letGo, turn: flip, canTurn } = useTurning({ last, paint })

  /* ───────── abrir y cerrar ───────── */

  useEffect(() => {
    if (!dialog.current!.open) dialog.current!.showModal()
  }, [])

  const close = useCallback(async () => {
    const element = dialog.current
    if (!element) return
    element.dataset.closing = ""
    await Promise.race([
      Promise.allSettled(element.getAnimations().map(({ finished }) => finished)),
      new Promise((resolve) => setTimeout(resolve, 400)),
    ])
    element.close()
  }, [])

  /* ───────── medir ───────── */

  useLayoutEffect(() => {
    const watcher = new ResizeObserver(([{ contentRect }]) => {
      const next = bookSize(contentRect.width, contentRect.height)
      setSize((now) => (now && now.page === next.page && now.tall === next.tall && now.perView === next.perView ? now : next))
    })
    watcher.observe(stage.current!)
    return () => watcher.disconnect()
  }, [])

  useEffect(() => {
    if (!size) return
    let current = true
    void document.fonts.ready.then(() => {
      const box = ruler.current
      if (!current || !box) return
      const pagesOfText = paginate(text, (chunk, page) => {
        box.textContent = chunk
        box.toggleAttribute("data-capital", opensWithCapital(chunk, page === 0))
        return box.scrollHeight <= box.clientHeight + 1
      })
      box.textContent = ""
      setTexts(pagesOfText)
    })
    return () => {
      current = false
    }
  }, [text, size])

  // si las páginas se reparten de nuevo, sigue abierto en la misma parte de la carta
  const place = useRef<number | null>(photo === undefined ? null : photoPlace(photo))
  const latestPages = useRef(pages)
  latestPages.current = pages
  const ready = size !== null && texts !== null
  useLayoutEffect(() => {
    if (!ready || place.current === null) return
    const same = spreadWith(place.current, pages.map(({ at }) => at), perView)
    if (same !== live.current.spread) rest(same)
  }, [ready, pages, perView, rest, live])
  const count = pages.length
  useEffect(() => {
    if (!ready || spread === 0) return
    place.current = latestPages.current[shownPages(spread, latestPages.current.length, perView)[0]]?.at ?? null
  }, [ready, spread, perView])

  const turn = useCallback(
    (way: Way) => {
      if (!calm()) return flip(way)
      if (canTurn(way)) rest(live.current.spread + (way === "next" ? 1 : -1))
    },
    [flip, canTurn, rest, live],
  )

  // se abre solo una vez: quien vuelve a la tapa la quiere ver
  const waitsToOpen = useRef(photo === undefined)
  useEffect(() => {
    if (!ready || !waitsToOpen.current) return
    const timer = setTimeout(
      () => {
        waitsToOpen.current = false
        if (live.current.spread === 0 && live.current.lift === 0) turn("next")
      },
      calm() ? 0 : COVER_PAUSE,
    )
    return () => clearTimeout(timer)
  }, [ready, turn, live])

  /* ───────── pasar las páginas con el dedo ───────── */

  const drag = useRef<{ x: number; grab: number; way: Way | null; held: boolean; edge: number; reach: number; time: number; speed: number } | null>(null)

  /** Dónde está el puntero, en anchos de página desde el lomo. */
  const fromSpine = (clientX: number) => {
    const { left, width } = stage.current!.getBoundingClientRect()
    const shift = perView === 1 || live.current.spread === 0 ? -0.5 : 0
    return (clientX - left - width / 2) / size!.page - shift
  }

  const onPointerDown = (event: PointerEvent) => {
    if (!size || event.button !== 0 || (event.target as Element).closest("button")) return
    drag.current = { x: event.clientX, grab: fromSpine(event.clientX), way: null, held: false, edge: 0, reach: 1, time: event.timeStamp, speed: 0 }
  }

  const peek = (event: PointerEvent) => {
    if (event.pointerType !== "mouse" || !size || calm()) return
    const x = fromSpine(event.clientX)
    const isIdle = live.current.leaf === null || live.current.lift === 0
    if (isIdle && x > 1 - CORNER && x < 1 && live.current.spread > 0 && canTurn("next") && hold("next")) letGo(PEEK)
    else if (live.current.to === PEEK && (x < 1 - CORNER * 1.6 || x > 1.04)) letGo(0)
  }

  const onPointerMove = (event: PointerEvent) => {
    const now = drag.current
    if (!now) return peek(event)
    const moved = event.clientX - now.x
    if (!now.way) {
      if (Math.abs(moved) < DRAG_STARTS) return
      now.way = moved < 0 ? "next" : "prev"
      if (calm() || !hold(now.way)) return
      now.held = true
      event.currentTarget.setPointerCapture(event.pointerId)
      now.reach = dragReach(now.way, now.grab, perView)
      now.edge = edgeOf(live.current.lift, live.current.leaf === 0)
      now.x = event.clientX
      return
    }
    if (!now.held) return
    const before = live.current.lift
    lift(liftFor(now.edge + (moved / size!.page) * now.reach, live.current.leaf === 0))
    const seconds = Math.max(1, event.timeStamp - now.time) / 1000
    now.speed = now.speed * 0.4 + ((live.current.lift - before) / seconds) * 0.6
    now.time = event.timeStamp
  }

  const onPointerUp = (event: PointerEvent) => {
    const now = drag.current
    drag.current = null
    if (!now) return
    if (!now.way) {
      // un toque: la mitad derecha avanza y la izquierda vuelve
      const back = perView === 1 ? now.grab < 0.3 : now.grab < 0
      const isOnBook = Math.abs(now.grab) < 1.1
      if (event.type === "pointerup" && isOnBook) turn(back ? "prev" : "next")
      return
    }
    if (!now.held) return void (calm() && event.type === "pointerup" && turn(now.way))
    // si se quedó quieta antes de soltarla, ya no lleva impulso
    const speed = event.timeStamp - now.time > 120 ? 0 : now.speed
    letGo(turnsOver(live.current.lift, speed) ? 1 : 0, speed)
  }

  /* ───────── dibujar ───────── */

  const view = leaf === null ? lookAt(spread, count, perView) : { left: lookAt(leaf, count, perView).left, right: lookAt(leaf + 1, count, perView).right }
  const contents: Book | null = size && { letter, author, isMine, partnerName, heart, pages, photos, size, onHeart }
  const title = titleOf(letter, language)
  const reading = shownPages(spread, count, perView)
  const where =
    spread === 0
      ? t.cover
      : reading.length === 2
        ? t.pages(reading[0] + 1, reading[1] + 1, count)
        : t.page(reading[0] + 1, count)
  /** el canto se va pasando de un lado al otro */
  const thickness = (side: "left" | "right") => {
    const leaves = side === "left" ? spread - 1 : last - spread
    return `${Math.min(7, Math.max(0, leaves) * 1.5)}px`
  }

  return (
    <dialog
      ref={dialog}
      className="reader"
      data-by={isMine ? "me" : "partner"}
      data-ready={ready || undefined}
      aria-label={title}
      onCancel={(event) => {
        if (event.target !== dialog.current) return
        event.preventDefault()
        void close()
      }}
      onClose={(event) => event.target === dialog.current && onClosed()}
      onKeyDown={(event) => {
        if (event.key === "ArrowRight" || event.key === "PageDown") turn("next")
        else if (event.key === "ArrowLeft" || event.key === "PageUp") turn("prev")
        else return
        event.preventDefault()
      }}
    >
      <button type="button" className="reader-button reader-close" aria-label={t.close} onClick={() => void close()}>
        <X aria-hidden />
      </button>

      <div
        ref={stage}
        className="reader-stage"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onPointerLeave={() => live.current.to === PEEK && letGo(0)}
      >
        {size && contents && (
          <div
            ref={spine}
            className="book"
            data-single={perView === 1 || undefined}
            data-closed={(spread === 0 && leaf === 0) || undefined}
            style={{ "--page": `${size.page}px`, "--tall": `${size.tall}px` } as CSSProperties}
          >
            {(["left", "right"] as const).map((side) => {
              const shown = view[side]
              if (shown === null || (side === "left" && perView === 1)) return null
              return (
                <div key={side} className="book-half" data-where={side} data-board={typeof shown === "number" || undefined} style={{ "--edge": thickness(side) } as CSSProperties}>
                  <div className="book-turned" key={calm() ? spread : undefined}>
                    <BookSide book={contents} side={shown} where={side} />
                  </div>
                  <i ref={(element) => (casts.current[side] = element)} className="book-cast" />
                </div>
              )
            })}
            {leaf !== null && (
              <BookLeaf
                key={leaf}
                ref={leafRef}
                stiff={leaf === 0}
                fades={perView === 1}
                front={<BookSide book={contents} side={lookAt(leaf, count, perView).right} where="right" copy />}
                back={<BookSide book={contents} side={lookAt(leaf + 1, count, perView).left} where="left" copy />}
              />
            )}
            <i className="book-ribbon" />
            <div className="book-page book-ruler" aria-hidden>
              <p ref={ruler} className="book-text" />
            </div>
          </div>
        )}
      </div>

      <nav className="reader-bar">
        <button type="button" className="reader-button" aria-label={t.previous} aria-disabled={spread === 0} onClick={() => turn("prev")}>
          <ChevronLeft aria-hidden />
        </button>
        <p aria-live="polite">{where}</p>
        <button type="button" className="reader-button" aria-label={t.next} aria-disabled={spread === last} onClick={() => turn("next")}>
          <ChevronRight aria-hidden />
        </button>
      </nav>
    </dialog>
  )
}
