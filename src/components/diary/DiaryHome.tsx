import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type MutableRefObject } from "react"
import { Link } from "react-router-dom"
import { toast } from "sonner"
import { useTheater } from "@/components/avatars/theater"
import { useCouple } from "@/hooks/useCouple"
import { useDiaryEntries } from "@/hooks/useDiaryEntries"
import { useGestures } from "@/hooks/useGestures"
import { openSurprise } from "@/lib/dailySurprise/opener"
import { greeting, partOfDay } from "@/lib/diary/clock"
import { receivedText, SCENES, sentText, type SceneKind } from "@/lib/diary/gestures"
import { dayLabel, filterLetters, groupByDay, hasFilters, latestNews, NO_FILTERS, sortLetters, type Letter, type LetterFilters } from "@/lib/diary/letters"
import { feelingOf, moodLabel, moodsIn } from "@/lib/diary/moods"
import { pathTo } from "@/lib/diary/views"
import { PAGE_SIZE, type Browsing, type Entrance } from "./browsing"
import { DeleteLetterDialog } from "./DeleteLetterDialog"
import { CloseIcon, RefreshIcon } from "./icons"
import { LetterCard } from "./LetterCard"
import { LetterSearch } from "./LetterSearch"
import { PaperScene, type SceneRef } from "./PaperScene"
import { useSky } from "./useSky"
import { useStaging } from "./useStaging"

const GIFTS: Record<SceneKind, { label: string; line: string }> = {
  abrazo: { label: "Abrazo", line: "Un abrazo para ti" },
  beso: { label: "Beso", line: "Te mando un besito" },
  baile: { label: "Baile", line: "¡Esta es nuestra canción!" },
  choque: { label: "Chócala", line: "¡Esa!" },
}

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches
const toTop = () => scrollTo({ top: 0, behavior: calm() ? "auto" : "smooth" })
const letterCount = (count: number) => (count === 1 ? "1 carta" : `${count} cartas`)

interface Props {
  entrance: Entrance
  hour: number
  today: string
  browsing: Browsing
  onBrowse(change: Partial<Browsing>): void
  searching: boolean
  onCloseSearch(): void
  onEdit(letter: Letter): void
  /** ¿la barra tiene la escena debajo? */
  onOverScene(over: boolean): void
  /** hasta dónde se había bajado la última vez */
  scroll: MutableRefObject<number>
}

export function DiaryHome(props: Props) {
  const { entrance, hour, today, browsing, onBrowse, searching, onCloseSearch, onEdit, onOverScene, scroll } = props
  const { filters, mode, shown } = browsing
  const { troupe, status } = useTheater()
  const { me, partner, loading: coupleLoading } = useCouple()
  const { entries, loading, failed, refreshing, refreshEntries, deleteEntry } = useDiaryEntries()
  const { arrivals, hearts, send, heart, seen } = useGestures(me.id, partner?.id)

  const scene = useRef<SceneRef>(null)
  const list = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const [mailed, setMailed] = useState(false)
  const [opened, setOpened] = useState(false)
  const [sending, setSending] = useState<SceneKind | null>(null)
  const [doomed, setDoomed] = useState<Letter | null>(null)

  const found = useMemo(() => sortLetters(filterLetters<Letter>(entries, filters)), [entries, filters])
  const days = useMemo(() => groupByDay(found.slice(0, shown)), [found, shown])
  const filtering = hasFilters(filters)

  /* ───────── los avatares ───────── */

  const { isHome, goHome, settle } = useStaging({
    troupe,
    scene,
    letters: list,
    panel,
    searching,
    alone: !partner,
    night: partOfDay(hour) === "noche",
    moveFor: (id) => feelingOf(entries.find((letter) => letter.id === id)?.mood ?? ""),
    onReturn: () => void playArrivals(),
  })

  // la escena con la que se llega; se repite completa si el 3D tarda en cargar
  useEffect(() => {
    if (status === "loading" || coupleLoading) return
    let current = true
    const enter = async () => {
      if (!isHome()) settle(true)
      else if (entrance.kind === "letter") {
        await troupe.deliver(goHome(true), {
          isPrivate: entrance.isPrivate,
          text: entrance.isPrivate
            ? "Esta queda guardada solo para mí"
            : partner
              ? `¡Carta para ${partner.name}!`
              : "¡Carta guardada!",
          reply: entrance.isPrivate ? "Aquí estoy si quieres contarme" : "La leo ya mismo",
          onArrive: () => setMailed(true),
        })
        setMailed(false)
      } else if (entrance.kind === "avatar" && partner) await troupe.together("choque", "me", "¿Qué tal me veo?", goHome(true))
      else if (entrance.kind === "back") troupe.live(goHome(true))
      else await troupe.greet(goHome(true))
      if (current) setOpened(true)
    }
    void enter()
    return () => {
      current = false
    }
    // solo al llegar: lo demás que cambie después no repite la escena
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [troupe, status, coupleLoading])

  /** Lo que la otra persona mandó: su avatar lo hace en cuanto se ve la escena. */
  const playing = useRef(false)
  const announced = useRef(new Set<string>())
  const playArrivals = async () => {
    const [next] = arrivals
    if (!next || !partner || !opened || playing.current) return
    const text = receivedText(next.kind, next.times, partner.name)
    if (status === "ready") {
      if (searching || !isHome()) {
        const key = next.ids.join()
        if (announced.current.has(key)) return
        announced.current.add(key)
        toast(text, { action: { label: "Ver", onClick: () => (onCloseSearch(), toTop()) } })
        return
      }
      playing.current = true
      const complete = await troupe.together(next.kind, "partner", text, goHome())
      playing.current = false
      if (!complete) return
    } else toast(text)
    seen(next.ids).catch((error) => console.error("El gesto se vio, pero no quedó marcado:", error))
  }
  useEffect(() => {
    void playArrivals()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [arrivals, opened, status])

  const give = async (kind: SceneKind) => {
    if (!partner || sending) return
    if (scrollY > 60) toTop()
    void troupe.together(kind, "me", GIFTS[kind].line, goHome()).then(() => playArrivals())
    setSending(kind)
    try {
      await send(kind)
      toast.success(sentText(kind, partner.name))
    } catch (error) {
      console.error("No se pudo mandar el gesto:", error)
      toast.error("No se pudo mandar. Revisa tu conexión e inténtalo de nuevo.")
    } finally {
      setSending(null)
    }
  }

  const openGift = (gift: HTMLElement) => {
    const { left, top, width } = gift.getBoundingClientRect()
    troupe.confetti(left + width / 2, top + scrollY)
    troupe.act("me", "emocionado", { thenRest: true })
    troupe.act("partner", "emocionado", { thenRest: true })
    // un momento para ver el confeti antes de que se abra
    setTimeout(openSurprise, status === "ready" && !calm() ? 500 : 0)
  }

  const wasSearching = useRef(searching)
  useEffect(() => {
    // al llegar, el lugar lo pone la escena de entrada
    if (wasSearching.current === searching) return
    wasSearching.current = searching
    settle(true)
    if (searching && innerWidth < 820) heading.current!.scrollIntoView({ block: "start", behavior: calm() ? "auto" : "smooth" })
  }, [searching, settle])

  useEffect(() => {
    if (!searching) return
    const timer = setTimeout(() => {
      if (!filtering) {
        troupe.act("me", "buscar")
        troupe.act("partner", "pensar")
        return
      }
      const any = found.length > 0
      troupe.act("me", filters.mood ? feelingOf(filters.mood) : any ? "feliz" : "triste")
      troupe.act("partner", filters.mood ? feelingOf(filters.mood) : any ? "emocionado" : "pensar")
      troupe.say("me", any ? letterCount(found.length) : "No la encuentro", 2.4)
    }, 350)
    return () => clearTimeout(timer)
  }, [troupe, searching, filtering, filters, found.length])

  /* ───────── la página ───────── */

  // antes que nada más mida: con qué parte de la página a la vista se llega
  useLayoutEffect(() => {
    scrollTo(0, entrance.kind === "back" ? scroll.current : 0)
    const remember = () => (scroll.current = scrollY)
    addEventListener("scroll", remember, { passive: true })
    return () => removeEventListener("scroll", remember)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useSky(() => scene.current!.measure().scene.height - 80, onOverScene)

  /* ───────── cartas ───────── */

  const filter = (change: Partial<LetterFilters>) => onBrowse({ filters: { ...filters, ...change }, shown: PAGE_SIZE })

  const refresh = async () => {
    try {
      await refreshEntries()
      toast.success("El diario está al día")
    } catch (error) {
      console.error("No se pudieron traer las cartas:", error)
      toast.error("No se pudo actualizar. Revisa tu conexión e inténtalo de nuevo.")
    }
  }

  const loveLetter = async (letter: Letter, button: HTMLElement) => {
    if (!hearts.given.has(letter.id)) {
      const { left, top, width } = button.getBoundingClientRect()
      troupe.hearts(left + width / 2, top + scrollY)
      troupe.act("partner", "enamorado", { thenRest: true })
    }
    try {
      await heart(letter)
    } catch (error) {
      console.error("No se pudo mandar el corazón:", error)
      toast.error("No se pudo mandar el corazón. Inténtalo de nuevo.")
    }
  }

  const answerDelete = async (confirmed: boolean) => {
    const letter = doomed!
    setDoomed(null)
    troupe.act("me", confirmed ? "neutral" : "feliz", { thenRest: true })
    if (!confirmed) return
    // la carta desaparece con el botón que la abrió: el foco queda en el título de la lista
    heading.current?.focus({ preventScroll: true })
    try {
      await deleteEntry(letter.id)
      toast.success("Carta borrada")
    } catch (error) {
      console.error("No se pudo borrar la carta:", error)
      toast.error("No se pudo borrar. La carta sigue en el diario.")
    }
  }

  // las tarjetas no se vuelven a dibujar porque cambien estas funciones
  const actions = useRef({ onEdit, loveLetter, troupe })
  actions.current = { onEdit, loveLetter, troupe }
  const editLetter = useCallback((letter: Letter) => actions.current.onEdit(letter), [])
  const giveHeart = useCallback((letter: Letter, button: HTMLElement) => void actions.current.loveLetter(letter, button), [])
  const readLetter = useCallback(() => actions.current.troupe.act("me", "leer"), [])
  const askDelete = useCallback((letter: Letter) => {
    setDoomed(letter)
    actions.current.troupe.act("me", "triste")
  }, [])

  const chips = [
    filters.text.trim() && { key: "text", label: `“${filters.text.trim()}”` },
    filters.mood && { key: "mood", label: moodLabel(filters.mood) },
    filters.day && { key: "day", label: dayLabel(filters.day, today) },
  ].filter((chip) => !!chip)

  return (
    <div className="diary">
      <PaperScene
        ref={scene}
        greeting={`${greeting(hour)}, ${me.name}`}
        news={coupleLoading || loading ? "" : latestNews(entries, partner, today)}
        unfold={entrance.kind === "visit"}
        mailed={mailed}
        onGift={openGift}
      />

      <div className="diary-page">
        {partner && (
          <div className="diary-gifts" role="group" aria-labelledby="gifts-title">
            <p id="gifts-title">Mándale a {partner.name}</p>
            <div>
              {SCENES.map((kind) => (
                <button key={kind} type="button" aria-busy={sending === kind} onClick={() => void give(kind)}>
                  {GIFTS[kind].label}
                </button>
              ))}
            </div>
          </div>
        )}
        {!partner && !coupleLoading && (
          <div className="diary-invite">
            <p>Vincula a tu pareja: verá tus cartas y su avatar vivirá aquí con el tuyo.</p>
            <Link className="diary-main" to={pathTo("partner")}>
              Vincular a mi pareja
            </Link>
          </div>
        )}

        <div className="diary-heading">
          <h2 ref={heading} tabIndex={-1}>
            Nuestras cartas
          </h2>
          <button
            type="button"
            className="diary-round diary-tip"
            aria-label="Traer cartas nuevas"
            aria-busy={refreshing}
            disabled={refreshing}
            onClick={() => void refresh()}
          >
            <RefreshIcon />
          </button>
          <div className="diary-switch" role="group" aria-label="Forma de ver las cartas">
            <button type="button" aria-pressed={mode === "thread"} onClick={() => onBrowse({ mode: "thread" })}>
              Hilo
            </button>
            <button type="button" aria-pressed={mode === "duet"} onClick={() => onBrowse({ mode: "duet" })}>
              Dueto
            </button>
          </div>
        </div>

        {chips.length > 0 && (
          <div className="diary-chips">
            {chips.map(({ key, label }) => (
              <button key={key} type="button" aria-label={`Quitar el filtro ${label}`} onClick={() => filter({ [key]: "" })}>
                {label} <CloseIcon />
              </button>
            ))}
          </div>
        )}
        <p className="sr-only" role="status">
          {filtering && letterCount(found.length)}
        </p>

        <div ref={list} className="diary-letters" data-mode={mode} aria-busy={loading}>
          {loading && <LettersOnTheWay />}
          {failed && (
            <div className="diary-empty">
              <h3>No se pudieron traer las cartas</h3>
              <p>Siguen guardadas. Revisa tu conexión y vuelve a intentar.</p>
              <button type="button" className="diary-main" disabled={refreshing} onClick={() => void refresh()}>
                Volver a intentar
              </button>
            </div>
          )}
          {!loading && !failed && found.length === 0 && (
            <div className="diary-empty">
              <h3>{filtering ? "Ninguna carta coincide" : "Aquí van sus cartas"}</h3>
              <p>
                {filtering
                  ? "Prueba con otra palabra o quita algún filtro."
                  : "Escribe la primera y tu avatar la lleva al buzón."}
              </p>
              {filtering ? (
                <button type="button" className="diary-quiet" onClick={() => filter(NO_FILTERS)}>
                  Quitar filtros
                </button>
              ) : (
                <Link className="diary-main" to={pathTo("write")}>
                  Escribir la primera
                </Link>
              )}
            </div>
          )}
          {days.map(({ day, letters }) => (
            <section key={day} className="diary-day">
              <h3>{dayLabel(day, today)}</h3>
              <div className="diary-row">
                {letters.map((letter) => {
                  const isMine = letter.userId === me.id
                  return (
                    <LetterCard
                      key={letter.id}
                      letter={letter}
                      author={isMine || !partner ? me : partner}
                      isMine={isMine}
                      partnerName={partner?.name}
                      heart={(isMine ? hearts.received : hearts.given).has(letter.id)}
                      today={today}
                      onEdit={editLetter}
                      onDelete={askDelete}
                      onHeart={giveHeart}
                      onRead={readLetter}
                    />
                  )
                })}
              </div>
            </section>
          ))}
          {found.length > shown && (
            <div className="diary-older">
              <button type="button" className="diary-quiet" onClick={() => onBrowse({ shown: shown + PAGE_SIZE })}>
                Ver cartas anteriores
              </button>
              <p>
                {shown} de {found.length}
              </p>
            </div>
          )}
        </div>
      </div>

      {searching && (
        <LetterSearch
          panel={panel}
          filters={filters}
          onChange={filter}
          moods={moodsIn(entries)}
          look={me.look}
          today={today}
          onClose={onCloseSearch}
          onWatch={(field) => troupe.watch(field)}
        />
      )}
      {doomed && <DeleteLetterDialog title={doomed.title} onAnswer={(confirmed) => void answerDelete(confirmed)} />}
    </div>
  )
}

const LettersOnTheWay = () => (
  <div className="diary-ghosts">
    <p role="status">Trayendo las cartas…</p>
    <div data-by="partner" />
    <div data-by="me" />
  </div>
)
