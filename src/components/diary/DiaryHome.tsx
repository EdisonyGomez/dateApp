import { useCallback, useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState, type MutableRefObject } from "react"
import { Link } from "react-router-dom"
import { toast } from "sonner"
import { useTheater } from "@/components/avatars/theater"
import { useCouple } from "@/hooks/useCouple"
import { useDiaryEntries } from "@/hooks/useDiaryEntries"
import { useGestures } from "@/hooks/useGestures"
import { useLanguage, useTexts } from "@/hooks/useLanguage"
import { openSurprise } from "@/lib/dailySurprise/opener"
import { greeting, partOfDay } from "@/lib/diary/clock"
import { receivedText, SCENES, sentText, type SceneKind } from "@/lib/diary/gestures"
import { dayLabel, filterLetters, groupByDay, hasFilters, latestNews, NO_FILTERS, sortLetters, titleOf, type Letter, type LetterFilters } from "@/lib/diary/letters"
import { feelingOf, moodLabel, moodsIn } from "@/lib/diary/moods"
import { letterTexts } from "@/lib/diary/texts"
import { textsNow } from "@/lib/i18n"
import { pathTo } from "@/lib/diary/views"
import { PAGE_SIZE, type Browsing, type Entrance } from "./browsing"
import { DeleteLetterDialog } from "./DeleteLetterDialog"
import { HeartDrift } from "./HeartDrift"
import { CloseIcon, RefreshIcon } from "./icons"
import { LetterCard } from "./LetterCard"
import { LetterSearch } from "./LetterSearch"
import { PaperScene, type SceneRef } from "./PaperScene"
import { useSky } from "./useSky"
import { useStaging } from "./useStaging"
import { homeTexts } from "./texts"

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches
const toTop = () => scrollTo({ top: 0, behavior: calm() ? "auto" : "smooth" })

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
  const t = useTexts(homeTexts)
  const language = useLanguage()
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
  /** cada gesto suelta una bandada de corazones al fondo */
  const [cheers, cheer] = useReducer((count: number) => count + 1, 0)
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
            ? t.keptForMe
            : partner
              ? t.letterFor(partner.name)
              : t.letterKept,
          reply: entrance.isPrivate ? t.hereForYou : t.readingNow,
          onArrive: () => setMailed(true),
        })
        setMailed(false)
      } else if (entrance.kind === "avatar" && partner) await troupe.together("choque", "me", t.howDoILook, goHome(true))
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
    const text = receivedText(next.kind, next.times, partner.name, language)
    if (status === "ready") {
      if (searching || !isHome()) {
        const key = next.ids.join()
        if (announced.current.has(key)) return
        announced.current.add(key)
        toast(text, { action: { label: t.see, onClick: () => (onCloseSearch(), toTop()) } })
        return
      }
      playing.current = true
      cheer()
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
    cheer()
    void troupe.together(kind, "me", t.gifts[kind].line, goHome()).then(() => playArrivals())
    setSending(kind)
    try {
      await send(kind)
      toast.success(sentText(kind, partner.name, language))
    } catch (error) {
      console.error("No se pudo mandar el gesto:", error)
      toast.error(t.giftFailed)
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
      troupe.say("me", any ? textsNow(letterTexts).count(found.length) : textsNow(homeTexts).notFound, 2.4)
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
      toast.success(t.upToDate)
    } catch (error) {
      console.error("No se pudieron traer las cartas:", error)
      toast.error(t.refreshFailed)
    }
  }

  const loveLetter = async (letter: Letter, button: HTMLElement) => {
    if (!hearts.given.has(letter.id)) {
      const { left, top, width } = button.getBoundingClientRect()
      troupe.hearts(left + width / 2, top + scrollY)
      cheer()
      troupe.act("partner", "enamorado", { thenRest: true })
    }
    try {
      await heart(letter)
    } catch (error) {
      console.error("No se pudo mandar el corazón:", error)
      toast.error(t.heartFailed)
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
      toast.success(t.letterDeleted)
    } catch (error) {
      console.error("No se pudo borrar la carta:", error)
      toast.error(t.deleteFailed)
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
    filters.mood && { key: "mood", label: moodLabel(filters.mood, language) },
    filters.day && { key: "day", label: dayLabel(filters.day, today, language) },
  ].filter((chip) => !!chip)

  return (
    <div className="diary">
      <HeartDrift where="page" wash cheers={cheers} />
      <PaperScene
        ref={scene}
        greeting={`${greeting(hour, language)}, ${me.name}`}
        news={coupleLoading || loading ? "" : latestNews(entries, partner, today, language)}
        unfold={entrance.kind === "visit"}
        mailed={mailed}
        cheers={cheers}
        onGift={openGift}
      />

      <div className="diary-page">
        {partner && (
          <div className="diary-gifts" role="group" aria-labelledby="gifts-title">
            <p id="gifts-title">{t.sendTo(partner.name)}</p>
            <div>
              {SCENES.map((kind) => (
                <button key={kind} type="button" aria-busy={sending === kind} onClick={() => void give(kind)}>
                  {t.gifts[kind].label}
                </button>
              ))}
            </div>
          </div>
        )}
        {!partner && !coupleLoading && (
          <div className="diary-invite">
            <p>{t.invite}</p>
            <Link className="diary-main" to={pathTo("partner")}>
              {t.linkPartner}
            </Link>
          </div>
        )}

        <div className="diary-heading">
          <h2 ref={heading} tabIndex={-1}>
            {t.ourLetters}
          </h2>
          <button
            type="button"
            className="diary-round diary-tip"
            aria-label={t.refresh}
            aria-busy={refreshing}
            disabled={refreshing}
            onClick={() => void refresh()}
          >
            <RefreshIcon />
          </button>
          <div className="diary-switch" role="group" aria-label={t.view}>
            <button type="button" aria-pressed={mode === "thread"} onClick={() => onBrowse({ mode: "thread" })}>
              {t.thread}
            </button>
            <button type="button" aria-pressed={mode === "duet"} onClick={() => onBrowse({ mode: "duet" })}>
              {t.duet}
            </button>
          </div>
        </div>

        {chips.length > 0 && (
          <div className="diary-chips">
            {chips.map(({ key, label }) => (
              <button key={key} type="button" aria-label={t.removeFilter(label)} onClick={() => filter({ [key]: "" })}>
                {label} <CloseIcon />
              </button>
            ))}
          </div>
        )}
        <p className="sr-only" role="status">
          {filtering && letterTexts[language].count(found.length)}
        </p>

        <div ref={list} className="diary-letters" data-mode={mode} aria-busy={loading}>
          {loading && <LettersOnTheWay>{t.loading}</LettersOnTheWay>}
          {failed && (
            <div className="diary-empty">
              <h3>{t.failed}</h3>
              <p>{t.failedHint}</p>
              <button type="button" className="diary-main" disabled={refreshing} onClick={() => void refresh()}>
                {t.retry}
              </button>
            </div>
          )}
          {!loading && !failed && found.length === 0 && (
            <div className="diary-empty">
              <h3>{filtering ? t.noMatch : t.empty}</h3>
              <p>
                {filtering
                  ? t.noMatchHint
                  : t.emptyHint}
              </p>
              {filtering ? (
                <button type="button" className="diary-quiet" onClick={() => filter(NO_FILTERS)}>
                  {t.clearFilters}
                </button>
              ) : (
                <Link className="diary-main" to={pathTo("write")}>
                  {t.writeFirst}
                </Link>
              )}
            </div>
          )}
          {days.map(({ day, letters }) => (
            <section key={day} className="diary-day">
              <h3>{dayLabel(day, today, language)}</h3>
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
                {t.older}
              </button>
              <p>
                {t.shown(shown, found.length)}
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
      {doomed && <DeleteLetterDialog title={titleOf(doomed, language)} onAnswer={(confirmed) => void answerDelete(confirmed)} />}
    </div>
  )
}

const LettersOnTheWay = ({ children }: { children: string }) => (
  <div className="diary-ghosts">
    <p role="status">{children}</p>
    <div data-by="partner" />
    <div data-by="me" />
  </div>
)
